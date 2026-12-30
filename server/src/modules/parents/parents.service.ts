import { MongoServerError, ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type {
    LinkedChildSummary,
    PaginatedParentsResult,
    ParentDetailItem,
    ParentFormOptions,
    ParentItem,
    ParentMyChildrenResult,
    ParentRelationship,
} from "./parents.types.js";
import type {
    CreateParentInput,
    ListParentsQuery,
    UpdateParentInput,
    UpdateParentStatusInput,
} from "./parents.validation.js";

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
            "This user already has an existing parent profile.",
            409
        );
    }
    throw error;
};

const mapParentDoc = (doc: Document): ParentItem => ({
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    name: String(doc.user?.name ?? "Unknown Parent"),
    email: String(doc.user?.email ?? ""),
    phoneNumber: typeof doc.phoneNumber === "string" ? doc.phoneNumber : null,
    address: typeof doc.address === "string" ? doc.address : null,
    occupation: typeof doc.occupation === "string" ? doc.occupation : null,
    isActive: doc.isActive !== false,
    linkedChildrenCount:
        typeof doc.linkedChildrenCount === "number"
            ? doc.linkedChildrenCount
            : 0,
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

const buildParentLookupStages = (): Document[] => [
    {
        $lookup: {
            from: COLLECTIONS.USERS,
            localField: "userId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1, email: 1 } }],
            as: "user",
        },
    },
    { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
    {
        $lookup: {
            from: COLLECTIONS.PARENT_STUDENTS,
            localField: "_id",
            foreignField: "parentId",
            pipeline: [{ $project: { _id: 1 } }],
            as: "linksList",
        },
    },
    {
        $addFields: {
            linkedChildrenCount: { $size: "$linksList" },
        },
    },
    {
        $project: {
            linksList: 0,
        },
    },
];

const fetchLinkedChildren = async (
    parentObjectId: ObjectId,
    activeStudentsOnly: boolean = false
): Promise<LinkedChildSummary[]> => {
    const pipeline: Document[] = [
        { $match: { parentId: parentObjectId } },
        {
            $lookup: {
                from: COLLECTIONS.STUDENTS,
                localField: "studentId",
                foreignField: "_id",
                as: "studentDoc",
            },
        },
        {
            $unwind: {
                path: "$studentDoc",
                preserveNullAndEmptyArrays: !activeStudentsOnly,
            },
        },
    ];

    if (activeStudentsOnly) {
        pipeline.push({
            $match: { "studentDoc.isActive": { $ne: false } },
        });
    }

    pipeline.push(
        {
            $lookup: {
                from: COLLECTIONS.USERS,
                localField: "studentDoc.userId",
                foreignField: "_id",
                pipeline: [{ $project: { _id: 1, name: 1 } }],
                as: "studentUser",
            },
        },
        {
            $unwind: {
                path: "$studentUser",
                preserveNullAndEmptyArrays: true,
            },
        },
        {
            $lookup: {
                from: COLLECTIONS.CLASSES,
                localField: "studentDoc.classId",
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
                localField: "studentDoc.sectionId",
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
        { $sort: { isPrimary: -1, "studentUser.name": 1 } }
    );

    const docs = await getCollection(COLLECTIONS.PARENT_STUDENTS)
        .aggregate(pipeline)
        .toArray();

    return docs.map((doc) => ({
        linkId: doc._id.toString(),
        studentId: doc.studentId.toString(),
        studentCode: String(doc.studentDoc?.studentId ?? ""),
        name: String(doc.studentUser?.name ?? "Unknown Student"),
        className:
            typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
        sectionName:
            typeof doc.sectionDoc?.name === "string"
                ? doc.sectionDoc.name
                : null,
        rollNumber:
            typeof doc.studentDoc?.rollNumber === "number"
                ? doc.studentDoc.rollNumber
                : 0,
        relationship: toRelationship(doc.relationship),
        isPrimary: doc.isPrimary === true,
        isEmergencyContact: doc.isEmergencyContact === true,
        studentIsActive: doc.studentDoc?.isActive !== false,
    }));
};

export const getParentById = async (id: string): Promise<ParentDetailItem> => {
    const parentObjectId = toObjectId(id, "parent ID");

    const [docs, linkedChildren] = await Promise.all([
        getCollection(COLLECTIONS.PARENTS)
            .aggregate([
                { $match: { _id: parentObjectId } },
                ...buildParentLookupStages(),
            ])
            .toArray(),
        fetchLinkedChildren(parentObjectId),
    ]);

    if (docs.length === 0) {
        throw new AppError("Parent profile not found.", 404);
    }

    return {
        ...mapParentDoc(docs[0]),
        linkedChildren,
    };
};

export const createParent = async (
    input: CreateParentInput
): Promise<ParentDetailItem> => {
    const userObjectId = toObjectId(input.userId, "userId");
    const usersCol = getCollection(COLLECTIONS.USERS);
    const parentsCol = getCollection(COLLECTIONS.PARENTS);

    const user = await usersCol.findOne(
        { _id: userObjectId },
        { projection: { _id: 1, role: 1 } }
    );

    if (!user) {
        throw new AppError("Selected user account was not found.", 404);
    }

    if (user.role !== "parent") {
        throw new AppError(
            "Only users with the 'parent' role can be linked to a parent profile.",
            400
        );
    }

    const existingProfile = await parentsCol.findOne(
        { userId: userObjectId },
        { projection: { _id: 1 } }
    );

    if (existingProfile) {
        throw new AppError(
            "This user already has an existing parent profile.",
            409
        );
    }

    const now = new Date();
    const documentToInsert: Document = {
        userId: userObjectId,
        phoneNumber: input.phoneNumber,
        address: input.address,
        isActive: true,
        createdAt: now,
        updatedAt: now,
    };

    if (input.occupation !== undefined) {
        documentToInsert.occupation = input.occupation;
    }

    try {
        const result = await parentsCol.insertOne(documentToInsert);
        return getParentById(result.insertedId.toString());
    } catch (error) {
        return mapMongoDuplicateError(error);
    }
};

export const listParents = async (
    query: ListParentsQuery
): Promise<PaginatedParentsResult> => {
    const matchFilter: Filter<Document> = {};

    if (query.status === "active") {
        matchFilter.isActive = { $ne: false };
    } else if (query.status === "inactive") {
        matchFilter.isActive = false;
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildParentLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [
                    { phoneNumber: regex },
                    { occupation: regex },
                    { address: regex },
                    { "user.name": regex },
                    { "user.email": regex },
                ],
            },
        });
    }

    const sortDirection = query.sortOrder === "asc" ? 1 : -1;
    const sortFieldMap: Record<ListParentsQuery["sortBy"], string> = {
        name: "user.name",
        createdAt: "createdAt",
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

    const [result] = await getCollection(COLLECTIONS.PARENTS)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        parents: (result?.items ?? []).map(mapParentDoc),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateParent = async (
    id: string,
    input: UpdateParentInput
): Promise<ParentDetailItem> => {
    const parentObjectId = toObjectId(id, "parent ID");
    const parentsCol = getCollection(COLLECTIONS.PARENTS);

    const existing = await parentsCol.findOne({ _id: parentObjectId });
    if (!existing) {
        throw new AppError("Parent profile not found.", 404);
    }

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.phoneNumber !== undefined) {
        updateFields.phoneNumber = input.phoneNumber;
    }
    if (input.address !== undefined) {
        updateFields.address = input.address;
    }
    if (input.occupation !== undefined) {
        updateFields.occupation = input.occupation;
    }

    await parentsCol.updateOne(
        { _id: parentObjectId },
        { $set: updateFields }
    );

    return getParentById(id);
};

export const updateParentStatus = async (
    id: string,
    input: UpdateParentStatusInput
): Promise<ParentDetailItem> => {
    const parentObjectId = toObjectId(id, "parent ID");

    const result = await getCollection(COLLECTIONS.PARENTS).updateOne(
        { _id: parentObjectId },
        {
            $set: {
                isActive: input.isActive,
                updatedAt: new Date(),
            },
        }
    );

    if (result.matchedCount === 0) {
        throw new AppError("Parent profile not found.", 404);
    }

    return getParentById(id);
};

export const getParentFormOptions = async (): Promise<ParentFormOptions> => {
    const [userDocs, parentLinks] = await Promise.all([
        getCollection(COLLECTIONS.USERS)
            .find(
                { role: "parent", isActive: { $ne: false } },
                { projection: { _id: 1, name: 1, email: 1 } }
            )
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.PARENTS)
            .find({}, { projection: { userId: 1 } })
            .toArray(),
    ]);

    const linkedUserIds = new Set(
        parentLinks.map((doc) => doc.userId?.toString()).filter(Boolean)
    );

    return {
        parentUsers: userDocs
            .filter((u) => !linkedUserIds.has(u._id.toString()))
            .map((u) => ({
                id: u._id.toString(),
                name: String(u.name ?? ""),
                email: String(u.email ?? ""),
            })),
    };
};

export const getMyChildren = async (
    userId: string
): Promise<ParentMyChildrenResult> => {
    const userObjectId = toObjectId(userId, "user ID");

    const parent = await getCollection(COLLECTIONS.PARENTS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );

    if (!parent) {
        return {
            hasProfile: false,
            isActive: false,
            children: [],
        };
    }

    if (parent.isActive === false) {
        return {
            hasProfile: true,
            isActive: false,
            children: [],
        };
    }

    const children = await fetchLinkedChildren(parent._id, true);

    return {
        hasProfile: true,
        isActive: true,
        children,
    };
};
