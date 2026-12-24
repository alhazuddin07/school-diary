import { MongoServerError, ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type {
    PaginatedParentStudentLinksResult,
    ParentRelationship,
    ParentStudentLinkFormOptions,
    ParentStudentLinkItem,
} from "./parent-student-links.types.js";
import type {
    CreateParentStudentLinkInput,
    ListParentStudentLinksQuery,
    UpdateParentStudentLinkInput,
} from "./parent-student-links.validation.js";

const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const toObjectId = (id: string, label: string = "ID"): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
    }
    return new ObjectId(id);
};

const toIsoOrNull = (value: unknown): string | null => {
    if (value instanceof Date) {
        return value.toISOString();
    }
    if (typeof value === "string") {
        return value;
    }
    return null;
};

const toRelationship = (value: unknown): ParentRelationship => {
    if (
        value === "father" ||
        value === "mother" ||
        value === "guardian" ||
        value === "other"
    ) {
        return value;
    }
    return "guardian";
};

const mapMongoDuplicateError = (error: unknown): never => {
    if (error instanceof MongoServerError && error.code === 11000) {
        throw new AppError(
            "This parent is already linked to the selected student.",
            409
        );
    }
    throw error;
};

const buildLinkLookupStages = (): Document[] => [
    {
        $lookup: {
            from: COLLECTIONS.PARENTS,
            localField: "parentId",
            foreignField: "_id",
            pipeline: [
                { $project: { _id: 1, userId: 1, phoneNumber: 1, isActive: 1 } },
            ],
            as: "parentDoc",
        },
    },
    { $unwind: { path: "$parentDoc", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.USERS,
            localField: "parentDoc.userId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1, email: 1 } }],
            as: "parentUser",
        },
    },
    { $unwind: { path: "$parentUser", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.STUDENTS,
            localField: "studentId",
            foreignField: "_id",
            pipeline: [
                {
                    $project: {
                        _id: 1,
                        userId: 1,
                        studentId: 1,
                        classId: 1,
                        sectionId: 1,
                        rollNumber: 1,
                        isActive: 1,
                    },
                },
            ],
            as: "studentDoc",
        },
    },
    { $unwind: { path: "$studentDoc", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.USERS,
            localField: "studentDoc.userId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1 } }],
            as: "studentUser",
        },
    },
    { $unwind: { path: "$studentUser", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.CLASSES,
            localField: "studentDoc.classId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1 } }],
            as: "classDoc",
        },
    },
    { $unwind: { path: "$classDoc", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.SECTIONS,
            localField: "studentDoc.sectionId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1 } }],
            as: "sectionDoc",
        },
    },
    { $unwind: { path: "$sectionDoc", preserveNullAndEmptyArrays: true } },
];

const mapLinkDoc = (doc: Document): ParentStudentLinkItem => ({
    id: doc._id.toString(),
    parentId: doc.parentId.toString(),
    parentName:
        typeof doc.parentUser?.name === "string" ? doc.parentUser.name : null,
    parentEmail:
        typeof doc.parentUser?.email === "string" ? doc.parentUser.email : null,
    parentPhone:
        typeof doc.parentDoc?.phoneNumber === "string"
            ? doc.parentDoc.phoneNumber
            : null,
    parentIsActive: doc.parentDoc?.isActive !== false,
    studentId: doc.studentId.toString(),
    studentCode:
        typeof doc.studentDoc?.studentId === "string"
            ? doc.studentDoc.studentId
            : null,
    studentName:
        typeof doc.studentUser?.name === "string" ? doc.studentUser.name : null,
    className:
        typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
    sectionName:
        typeof doc.sectionDoc?.name === "string" ? doc.sectionDoc.name : null,
    rollNumber:
        typeof doc.studentDoc?.rollNumber === "number"
            ? doc.studentDoc.rollNumber
            : 0,
    studentIsActive: doc.studentDoc?.isActive !== false,
    relationship: toRelationship(doc.relationship),
    isPrimary: doc.isPrimary === true,
    isEmergencyContact: doc.isEmergencyContact === true,
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

const validateActiveParentAndStudent = async (
    parentObjectId: ObjectId,
    studentObjectId: ObjectId
): Promise<void> => {
    const [parentDoc, studentDoc] = await Promise.all([
        getCollection(COLLECTIONS.PARENTS).findOne({ _id: parentObjectId }),
        getCollection(COLLECTIONS.STUDENTS).findOne({ _id: studentObjectId }),
    ]);

    if (!parentDoc) {
        throw new AppError("Selected parent profile was not found.", 404);
    }
    if (parentDoc.isActive === false) {
        throw new AppError(
            "Inactive parent profiles cannot be linked to students.",
            400
        );
    }

    if (!studentDoc) {
        throw new AppError("Selected student profile was not found.", 404);
    }
    if (studentDoc.isActive === false) {
        throw new AppError(
            "Inactive student profiles cannot be linked to parents.",
            400
        );
    }
};

export const getLinkById = async (id: string): Promise<ParentStudentLinkItem> => {
    const linkObjectId = toObjectId(id, "link ID");

    const docs = await getCollection(COLLECTIONS.PARENT_STUDENTS)
        .aggregate([
            { $match: { _id: linkObjectId } },
            ...buildLinkLookupStages(),
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Parent-student link not found.", 404);
    }

    return mapLinkDoc(docs[0]);
};

export const createLink = async (
    input: CreateParentStudentLinkInput
): Promise<ParentStudentLinkItem> => {
    const parentObjectId = toObjectId(input.parentId, "parentId");
    const studentObjectId = toObjectId(input.studentId, "studentId");

    await validateActiveParentAndStudent(parentObjectId, studentObjectId);

    const linksCol = getCollection(COLLECTIONS.PARENT_STUDENTS);
    const existing = await linksCol.findOne(
        { parentId: parentObjectId, studentId: studentObjectId },
        { projection: { _id: 1 } }
    );

    if (existing) {
        throw new AppError(
            "This parent is already linked to the selected student.",
            409
        );
    }

    const now = new Date();
    try {
        const result = await linksCol.insertOne({
            parentId: parentObjectId,
            studentId: studentObjectId,
            relationship: input.relationship,
            isPrimary: input.isPrimary,
            isEmergencyContact: input.isEmergencyContact,
            createdAt: now,
            updatedAt: now,
        });

        return getLinkById(result.insertedId.toString());
    } catch (error) {
        return mapMongoDuplicateError(error);
    }
};

export const listLinks = async (
    query: ListParentStudentLinksQuery
): Promise<PaginatedParentStudentLinksResult> => {
    const matchFilter: Filter<Document> = {};

    if (query.parentId) {
        matchFilter.parentId = toObjectId(query.parentId, "parentId");
    }
    if (query.studentId) {
        matchFilter.studentId = toObjectId(query.studentId, "studentId");
    }
    if (query.relationship !== "all") {
        matchFilter.relationship = query.relationship;
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildLinkLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [
                    { "parentUser.name": regex },
                    { "parentUser.email": regex },
                    { "studentUser.name": regex },
                    { "studentDoc.studentId": regex },
                ],
            },
        });
    }

    const sortDirection = query.sortOrder === "asc" ? 1 : -1;
    const sortFieldMap: Record<ListParentStudentLinksQuery["sortBy"], string> =
        {
            createdAt: "createdAt",
            parentName: "parentUser.name",
            studentName: "studentUser.name",
        };

    pipeline.push({
        $sort: {
            [sortFieldMap[query.sortBy]]: sortDirection,
            _id: sortDirection,
        },
    });

    const skip = (query.page - 1) * query.limit;

    pipeline.push({
        $facet: {
            metadata: [{ $count: "total" }],
            items: [{ $skip: skip }, { $limit: query.limit }],
        },
    });

    const [result] = await getCollection(COLLECTIONS.PARENT_STUDENTS)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        links: (result?.items ?? []).map(mapLinkDoc),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateLink = async (
    id: string,
    input: UpdateParentStudentLinkInput
): Promise<ParentStudentLinkItem> => {
    const linkObjectId = toObjectId(id, "link ID");
    const linksCol = getCollection(COLLECTIONS.PARENT_STUDENTS);

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.relationship !== undefined) {
        updateFields.relationship = input.relationship;
    }
    if (input.isPrimary !== undefined) {
        updateFields.isPrimary = input.isPrimary;
    }
    if (input.isEmergencyContact !== undefined) {
        updateFields.isEmergencyContact = input.isEmergencyContact;
    }

    const result = await linksCol.updateOne(
        { _id: linkObjectId },
        { $set: updateFields }
    );

    if (result.matchedCount === 0) {
        throw new AppError("Parent-student link not found.", 404);
    }

    return getLinkById(id);
};

export const deleteLink = async (id: string): Promise<void> => {
    const linkObjectId = toObjectId(id, "link ID");

    const result = await getCollection(COLLECTIONS.PARENT_STUDENTS).deleteOne({
        _id: linkObjectId,
    });

    if (result.deletedCount === 0) {
        throw new AppError("Parent-student link not found.", 404);
    }
};

export const getLinkFormOptions =
    async (): Promise<ParentStudentLinkFormOptions> => {
        const [parentDocs, studentDocs] = await Promise.all([
            getCollection(COLLECTIONS.PARENTS)
                .aggregate([
                    { $match: { isActive: { $ne: false } } },
                    {
                        $lookup: {
                            from: COLLECTIONS.USERS,
                            localField: "userId",
                            foreignField: "_id",
                            pipeline: [{ $project: { _id: 1, name: 1, email: 1 } }],
                            as: "user",
                        },
                    },
                    {
                        $unwind: {
                            path: "$user",
                            preserveNullAndEmptyArrays: true,
                        },
                    },
                    { $sort: { "user.name": 1 } },
                ])
                .toArray(),
            getCollection(COLLECTIONS.STUDENTS)
                .aggregate([
                    { $match: { isActive: { $ne: false } } },
                    {
                        $lookup: {
                            from: COLLECTIONS.USERS,
                            localField: "userId",
                            foreignField: "_id",
                            pipeline: [{ $project: { _id: 1, name: 1 } }],
                            as: "user",
                        },
                    },
                    {
                        $unwind: {
                            path: "$user",
                            preserveNullAndEmptyArrays: true,
                        },
                    },
                    {
                        $lookup: {
                            from: COLLECTIONS.CLASSES,
                            localField: "classId",
                            foreignField: "_id",
                            pipeline: [{ $project: { _id: 1, name: 1 } }],
                            as: "classDoc",
                        },
                    },
                    {
                        $unwind: {
                            path: "$classDoc",
                            preserveNullAndEmptyArrays: true,
                        },
                    },
                    {
                        $lookup: {
                            from: COLLECTIONS.SECTIONS,
                            localField: "sectionId",
                            foreignField: "_id",
                            pipeline: [{ $project: { _id: 1, name: 1 } }],
                            as: "sectionDoc",
                        },
                    },
                    {
                        $unwind: {
                            path: "$sectionDoc",
                            preserveNullAndEmptyArrays: true,
                        },
                    },
                    { $sort: { "user.name": 1 } },
                ])
                .toArray(),
        ]);

        return {
            parents: parentDocs.map((p) => ({
                id: p._id.toString(),
                name: String(p.user?.name ?? "Unknown Parent"),
                email: String(p.user?.email ?? ""),
                phoneNumber:
                    typeof p.phoneNumber === "string" ? p.phoneNumber : null,
            })),
            students: studentDocs.map((s) => ({
                id: s._id.toString(),
                studentCode: String(s.studentId ?? ""),
                name: String(s.user?.name ?? "Unknown Student"),
                className:
                    typeof s.classDoc?.name === "string"
                        ? s.classDoc.name
                        : null,
                sectionName:
                    typeof s.sectionDoc?.name === "string"
                        ? s.sectionDoc.name
                        : null,
            })),
        };
    };
