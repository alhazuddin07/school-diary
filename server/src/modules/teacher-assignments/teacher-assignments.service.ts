import { MongoServerError, ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type {
    PaginatedTeacherAssignmentsResult,
    TeacherAssignmentFormOptions,
    TeacherAssignmentItem,
} from "./teacher-assignments.types.js";
import type {
    CreateTeacherAssignmentInput,
    ListTeacherAssignmentsQuery,
    UpdateTeacherAssignmentInput,
} from "./teacher-assignments.validation.js";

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

const mapMongoDuplicateError = (error: unknown): never => {
    if (error instanceof MongoServerError && error.code === 11000) {
        throw new AppError(
            "This teacher is already assigned to the selected class, section, and subject.",
            409
        );
    }
    throw error;
};

const buildAssignmentLookupStages = (): Document[] => [
    {
        $lookup: {
            from: COLLECTIONS.TEACHERS,
            localField: "teacherId",
            foreignField: "_id",
            pipeline: [
                { $project: { _id: 1, userId: 1, employeeId: 1, isActive: 1 } },
            ],
            as: "teacherDoc",
        },
    },
    { $unwind: { path: "$teacherDoc", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.USERS,
            localField: "teacherDoc.userId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1 } }],
            as: "teacherUser",
        },
    },
    { $unwind: { path: "$teacherUser", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.CLASSES,
            localField: "classId",
            foreignField: "_id",
            pipeline: [
                { $project: { _id: 1, name: 1, academicYear: 1, isActive: 1 } },
            ],
            as: "classDoc",
        },
    },
    { $unwind: { path: "$classDoc", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.SECTIONS,
            localField: "sectionId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1, isActive: 1 } }],
            as: "sectionDoc",
        },
    },
    { $unwind: { path: "$sectionDoc", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.SUBJECTS,
            localField: "subjectId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1, code: 1, isActive: 1 } }],
            as: "subjectDoc",
        },
    },
    { $unwind: { path: "$subjectDoc", preserveNullAndEmptyArrays: true } },
];

const mapAssignmentDoc = (doc: Document): TeacherAssignmentItem => ({
    id: doc._id.toString(),
    teacherId: doc.teacherId.toString(),
    teacherName:
        typeof doc.teacherUser?.name === "string" ? doc.teacherUser.name : null,
    teacherEmployeeId:
        typeof doc.teacherDoc?.employeeId === "string"
            ? doc.teacherDoc.employeeId
            : null,
    teacherIsActive: doc.teacherDoc?.isActive !== false,
    classId: doc.classId.toString(),
    className: typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
    academicYear:
        typeof doc.classDoc?.academicYear === "string"
            ? doc.classDoc.academicYear
            : null,
    classIsActive: doc.classDoc?.isActive !== false,
    sectionId: doc.sectionId.toString(),
    sectionName:
        typeof doc.sectionDoc?.name === "string" ? doc.sectionDoc.name : null,
    sectionIsActive: doc.sectionDoc?.isActive !== false,
    subjectId: doc.subjectId.toString(),
    subjectName:
        typeof doc.subjectDoc?.name === "string" ? doc.subjectDoc.name : null,
    subjectCode:
        typeof doc.subjectDoc?.code === "string" ? doc.subjectDoc.code : null,
    subjectIsActive: doc.subjectDoc?.isActive !== false,
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

const validateAssignmentReferences = async (
    teacherObjectId: ObjectId,
    classObjectId: ObjectId,
    sectionObjectId: ObjectId,
    subjectObjectId: ObjectId
): Promise<void> => {
    const [teacherDoc, classDoc, sectionDoc, subjectDoc] = await Promise.all([
        getCollection(COLLECTIONS.TEACHERS).findOne({ _id: teacherObjectId }),
        getCollection(COLLECTIONS.CLASSES).findOne({ _id: classObjectId }),
        getCollection(COLLECTIONS.SECTIONS).findOne({ _id: sectionObjectId }),
        getCollection(COLLECTIONS.SUBJECTS).findOne({ _id: subjectObjectId }),
    ]);

    if (!teacherDoc) {
        throw new AppError("Selected teacher profile was not found.", 404);
    }
    if (teacherDoc.isActive === false) {
        throw new AppError(
            "Inactive teachers cannot be assigned to classes.",
            400
        );
    }

    if (!classDoc) {
        throw new AppError("Selected class was not found.", 404);
    }
    if (classDoc.isActive === false) {
        throw new AppError(
            "Inactive classes cannot be used for teacher assignments.",
            400
        );
    }

    if (!sectionDoc) {
        throw new AppError("Selected section was not found.", 404);
    }
    if (sectionDoc.isActive === false) {
        throw new AppError(
            "Inactive sections cannot be used for teacher assignments.",
            400
        );
    }
    if (
        !(sectionDoc.classId instanceof ObjectId) ||
        !sectionDoc.classId.equals(classObjectId)
    ) {
        throw new AppError(
            "Selected section does not belong to the selected class.",
            400
        );
    }

    if (!subjectDoc) {
        throw new AppError("Selected subject was not found.", 404);
    }
    if (subjectDoc.isActive === false) {
        throw new AppError(
            "Inactive subjects cannot be used for teacher assignments.",
            400
        );
    }
};

const ensureUniqueAssignment = async (
    teacherObjectId: ObjectId,
    classObjectId: ObjectId,
    sectionObjectId: ObjectId,
    subjectObjectId: ObjectId,
    excludeId?: ObjectId
): Promise<void> => {
    const filter: Filter<Document> = {
        teacherId: teacherObjectId,
        classId: classObjectId,
        sectionId: sectionObjectId,
        subjectId: subjectObjectId,
    };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    const existing = await getCollection(
        COLLECTIONS.TEACHER_ASSIGNMENTS
    ).findOne(filter, { projection: { _id: 1 } });

    if (existing) {
        throw new AppError(
            "This teacher is already assigned to the selected class, section, and subject.",
            409
        );
    }
};

export const getAssignmentById = async (
    id: string
): Promise<TeacherAssignmentItem> => {
    const assignmentObjectId = toObjectId(id, "assignment ID");

    const docs = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
        .aggregate([
            { $match: { _id: assignmentObjectId } },
            ...buildAssignmentLookupStages(),
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Teacher assignment not found.", 404);
    }

    return mapAssignmentDoc(docs[0]);
};

export const createAssignment = async (
    input: CreateTeacherAssignmentInput
): Promise<TeacherAssignmentItem> => {
    const teacherObjectId = toObjectId(input.teacherId, "teacherId");
    const classObjectId = toObjectId(input.classId, "classId");
    const sectionObjectId = toObjectId(input.sectionId, "sectionId");
    const subjectObjectId = toObjectId(input.subjectId, "subjectId");

    await validateAssignmentReferences(
        teacherObjectId,
        classObjectId,
        sectionObjectId,
        subjectObjectId
    );
    await ensureUniqueAssignment(
        teacherObjectId,
        classObjectId,
        sectionObjectId,
        subjectObjectId
    );

    const now = new Date();
    try {
        const result = await getCollection(
            COLLECTIONS.TEACHER_ASSIGNMENTS
        ).insertOne({
            teacherId: teacherObjectId,
            classId: classObjectId,
            sectionId: sectionObjectId,
            subjectId: subjectObjectId,
            createdAt: now,
            updatedAt: now,
        });

        return getAssignmentById(result.insertedId.toString());
    } catch (error) {
        return mapMongoDuplicateError(error);
    }
};

export const listAssignments = async (
    query: ListTeacherAssignmentsQuery
): Promise<PaginatedTeacherAssignmentsResult> => {
    const matchFilter: Filter<Document> = {};

    if (query.teacherId) {
        matchFilter.teacherId = toObjectId(query.teacherId, "teacherId");
    }
    if (query.classId) {
        matchFilter.classId = toObjectId(query.classId, "classId");
    }
    if (query.sectionId) {
        matchFilter.sectionId = toObjectId(query.sectionId, "sectionId");
    }
    if (query.subjectId) {
        matchFilter.subjectId = toObjectId(query.subjectId, "subjectId");
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildAssignmentLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [
                    { "teacherUser.name": regex },
                    { "teacherDoc.employeeId": regex },
                    { "classDoc.name": regex },
                    { "sectionDoc.name": regex },
                    { "subjectDoc.name": regex },
                    { "subjectDoc.code": regex },
                ],
            },
        });
    }

    const sortDirection = query.sortOrder === "asc" ? 1 : -1;
    const sortFieldMap: Record<ListTeacherAssignmentsQuery["sortBy"], string> = {
        createdAt: "createdAt",
        teacherName: "teacherUser.name",
        className: "classDoc.name",
        subjectName: "subjectDoc.name",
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

    const [result] = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        assignments: (result?.items ?? []).map(mapAssignmentDoc),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateAssignment = async (
    id: string,
    input: UpdateTeacherAssignmentInput
): Promise<TeacherAssignmentItem> => {
    const assignmentObjectId = toObjectId(id, "assignment ID");
    const assignmentsCol = getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS);

    const existing = await assignmentsCol.findOne({ _id: assignmentObjectId });
    if (!existing) {
        throw new AppError("Teacher assignment not found.", 404);
    }

    const nextTeacherId = input.teacherId
        ? toObjectId(input.teacherId, "teacherId")
        : (existing.teacherId as ObjectId);
    const nextClassId = input.classId
        ? toObjectId(input.classId, "classId")
        : (existing.classId as ObjectId);
    const nextSectionId = input.sectionId
        ? toObjectId(input.sectionId, "sectionId")
        : (existing.sectionId as ObjectId);
    const nextSubjectId = input.subjectId
        ? toObjectId(input.subjectId, "subjectId")
        : (existing.subjectId as ObjectId);

    await validateAssignmentReferences(
        nextTeacherId,
        nextClassId,
        nextSectionId,
        nextSubjectId
    );
    await ensureUniqueAssignment(
        nextTeacherId,
        nextClassId,
        nextSectionId,
        nextSubjectId,
        assignmentObjectId
    );

    try {
        await assignmentsCol.updateOne(
            { _id: assignmentObjectId },
            {
                $set: {
                    teacherId: nextTeacherId,
                    classId: nextClassId,
                    sectionId: nextSectionId,
                    subjectId: nextSubjectId,
                    updatedAt: new Date(),
                },
            }
        );
    } catch (error) {
        return mapMongoDuplicateError(error);
    }

    return getAssignmentById(id);
};

export const deleteAssignment = async (id: string): Promise<void> => {
    const assignmentObjectId = toObjectId(id, "assignment ID");

    const result = await getCollection(
        COLLECTIONS.TEACHER_ASSIGNMENTS
    ).deleteOne({ _id: assignmentObjectId });

    if (result.deletedCount === 0) {
        throw new AppError("Teacher assignment not found.", 404);
    }
};

export const getAssignmentFormOptions =
    async (): Promise<TeacherAssignmentFormOptions> => {
        const [teacherDocs, classDocs, sectionDocs, subjectDocs] =
            await Promise.all([
                getCollection(COLLECTIONS.TEACHERS)
                    .aggregate([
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
                        { $sort: { "user.name": 1 } },
                    ])
                    .toArray(),
                getCollection(COLLECTIONS.CLASSES)
                    .find({})
                    .sort({ name: 1 })
                    .toArray(),
                getCollection(COLLECTIONS.SECTIONS)
                    .find({})
                    .sort({ name: 1 })
                    .toArray(),
                getCollection(COLLECTIONS.SUBJECTS)
                    .find({})
                    .sort({ name: 1 })
                    .toArray(),
            ]);

        return {
            teachers: teacherDocs.map((t) => ({
                id: t._id.toString(),
                name: String(t.user?.name ?? "Unknown Teacher"),
                employeeId: String(t.employeeId ?? ""),
                isActive: t.isActive !== false,
            })),
            classes: classDocs.map((c) => ({
                id: c._id.toString(),
                name: String(c.name ?? ""),
                academicYear: String(c.academicYear ?? ""),
                isActive: c.isActive !== false,
            })),
            sections: sectionDocs.map((s) => ({
                id: s._id.toString(),
                classId: s.classId?.toString() ?? "",
                name: String(s.name ?? ""),
                isActive: s.isActive !== false,
            })),
            subjects: subjectDocs.map((sub) => ({
                id: sub._id.toString(),
                name: String(sub.name ?? ""),
                code: String(sub.code ?? ""),
                isActive: sub.isActive !== false,
            })),
        };
    };
