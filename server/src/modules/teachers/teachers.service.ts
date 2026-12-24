import { MongoServerError, ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type {
    EmploymentStatus,
    PaginatedTeachersResult,
    TeacherAssignmentSummary,
    TeacherDetailItem,
    TeacherFormOptions,
    TeacherItem,
} from "./teachers.types.js";
import type {
    CreateTeacherInput,
    ListTeachersQuery,
    UpdateTeacherInput,
    UpdateTeacherStatusInput,
} from "./teachers.validation.js";

const normalizeEmployeeId = (employeeId: string): string => {
    return employeeId.trim().replace(/\s+/g, "").toUpperCase();
};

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

const toEmploymentStatus = (value: unknown): EmploymentStatus => {
    if (value === "part-time" || value === "contract") {
        return value;
    }
    return "full-time";
};

const mapMongoDuplicateError = (error: unknown): never => {
    if (error instanceof MongoServerError && error.code === 11000) {
        const keyPattern = error.keyPattern as Record<string, unknown> | undefined;
        if (keyPattern?.userId || error.message.includes("userId")) {
            throw new AppError(
                "This user already has an existing teacher profile.",
                409
            );
        }
        if (
            keyPattern?.normalizedEmployeeId ||
            keyPattern?.employeeId ||
            error.message.includes("normalizedEmployeeId")
        ) {
            throw new AppError(
                "A teacher with this Employee ID already exists.",
                409
            );
        }
        throw new AppError("Duplicate teacher profile record.", 409);
    }
    throw error;
};

const mapTeacherDoc = (doc: Document): TeacherItem => ({
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    name: String(doc.user?.name ?? "Unknown Teacher"),
    email: String(doc.user?.email ?? ""),
    employeeId: String(doc.employeeId ?? ""),
    designation: typeof doc.designation === "string" ? doc.designation : null,
    qualification:
        typeof doc.qualification === "string" ? doc.qualification : null,
    phoneNumber: typeof doc.phoneNumber === "string" ? doc.phoneNumber : null,
    address: typeof doc.address === "string" ? doc.address : null,
    joiningDate: toIsoOrNull(doc.joiningDate),
    employmentStatus: toEmploymentStatus(doc.employmentStatus),
    isActive: doc.isActive !== false,
    assignmentCount:
        typeof doc.assignmentCount === "number" ? doc.assignmentCount : 0,
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

const buildTeacherLookupStages = (): Document[] => [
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
            from: COLLECTIONS.TEACHER_ASSIGNMENTS,
            localField: "_id",
            foreignField: "teacherId",
            pipeline: [{ $project: { _id: 1 } }],
            as: "assignmentsList",
        },
    },
    {
        $addFields: {
            assignmentCount: { $size: "$assignmentsList" },
        },
    },
    {
        $project: {
            assignmentsList: 0,
        },
    },
];

const ensureUniqueEmployeeId = async (
    employeeId: string,
    excludeId?: ObjectId
): Promise<void> => {
    const normCode = normalizeEmployeeId(employeeId);
    const filter: Filter<Document> = {
        $or: [
            { normalizedEmployeeId: normCode },
            { employeeId: { $regex: `^${escapeRegex(employeeId)}$`, $options: "i" } },
        ],
    };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    const existing = await getCollection(COLLECTIONS.TEACHERS).findOne(filter, {
        projection: { _id: 1 },
    });

    if (existing) {
        throw new AppError("A teacher with this Employee ID already exists.", 409);
    }
};

const fetchTeacherAssignments = async (
    teacherObjectId: ObjectId
): Promise<TeacherAssignmentSummary[]> => {
    const docs = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
        .aggregate([
            { $match: { teacherId: teacherObjectId } },
            {
                $lookup: {
                    from: COLLECTIONS.CLASSES,
                    localField: "classId",
                    foreignField: "_id",
                    pipeline: [{ $project: { _id: 1, name: 1, academicYear: 1 } }],
                    as: "classDoc",
                },
            },
            { $unwind: { path: "$classDoc", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: COLLECTIONS.SECTIONS,
                    localField: "sectionId",
                    foreignField: "_id",
                    pipeline: [{ $project: { _id: 1, name: 1 } }],
                    as: "sectionDoc",
                },
            },
            { $unwind: { path: "$sectionDoc", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: COLLECTIONS.SUBJECTS,
                    localField: "subjectId",
                    foreignField: "_id",
                    pipeline: [{ $project: { _id: 1, name: 1, code: 1 } }],
                    as: "subjectDoc",
                },
            },
            { $unwind: { path: "$subjectDoc", preserveNullAndEmptyArrays: true } },
            { $sort: { "classDoc.name": 1, "sectionDoc.name": 1, "subjectDoc.name": 1 } },
        ])
        .toArray();

    return docs.map((doc) => ({
        id: doc._id.toString(),
        classId: doc.classId.toString(),
        className: typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
        academicYear:
            typeof doc.classDoc?.academicYear === "string"
                ? doc.classDoc.academicYear
                : null,
        sectionId: doc.sectionId.toString(),
        sectionName:
            typeof doc.sectionDoc?.name === "string" ? doc.sectionDoc.name : null,
        subjectId: doc.subjectId.toString(),
        subjectName:
            typeof doc.subjectDoc?.name === "string" ? doc.subjectDoc.name : null,
        subjectCode:
            typeof doc.subjectDoc?.code === "string" ? doc.subjectDoc.code : null,
    }));
};

export const getTeacherById = async (id: string): Promise<TeacherDetailItem> => {
    const teacherObjectId = toObjectId(id, "teacher ID");

    const [docs, assignments] = await Promise.all([
        getCollection(COLLECTIONS.TEACHERS)
            .aggregate([
                { $match: { _id: teacherObjectId } },
                ...buildTeacherLookupStages(),
            ])
            .toArray(),
        fetchTeacherAssignments(teacherObjectId),
    ]);

    if (docs.length === 0) {
        throw new AppError("Teacher profile not found.", 404);
    }

    return {
        ...mapTeacherDoc(docs[0]),
        assignments,
    };
};

export const createTeacher = async (
    input: CreateTeacherInput
): Promise<TeacherDetailItem> => {
    const userObjectId = toObjectId(input.userId, "userId");
    const usersCol = getCollection(COLLECTIONS.USERS);
    const teachersCol = getCollection(COLLECTIONS.TEACHERS);

    const user = await usersCol.findOne(
        { _id: userObjectId },
        { projection: { _id: 1, role: 1 } }
    );

    if (!user) {
        throw new AppError("Selected user account was not found.", 404);
    }

    if (user.role !== "teacher") {
        throw new AppError(
            "Only users with the 'teacher' role can be linked to a teacher profile.",
            400
        );
    }

    const existingProfile = await teachersCol.findOne(
        { userId: userObjectId },
        { projection: { _id: 1 } }
    );

    if (existingProfile) {
        throw new AppError(
            "This user already has an existing teacher profile.",
            409
        );
    }

    const cleanEmployeeId = input.employeeId.trim();
    await ensureUniqueEmployeeId(cleanEmployeeId);

    const now = new Date();
    const documentToInsert: Document = {
        userId: userObjectId,
        employeeId: cleanEmployeeId,
        normalizedEmployeeId: normalizeEmployeeId(cleanEmployeeId),
        employmentStatus: input.employmentStatus,
        isActive: true,
        createdAt: now,
        updatedAt: now,
    };

    if (input.designation !== undefined) {
        documentToInsert.designation = input.designation;
    }
    if (input.qualification !== undefined) {
        documentToInsert.qualification = input.qualification;
    }
    if (input.phoneNumber !== undefined) {
        documentToInsert.phoneNumber = input.phoneNumber;
    }
    if (input.address !== undefined) {
        documentToInsert.address = input.address;
    }
    if (input.joiningDate !== undefined) {
        documentToInsert.joiningDate = input.joiningDate;
    }

    try {
        const result = await teachersCol.insertOne(documentToInsert);
        return getTeacherById(result.insertedId.toString());
    } catch (error) {
        return mapMongoDuplicateError(error);
    }
};

export const listTeachers = async (
    query: ListTeachersQuery
): Promise<PaginatedTeachersResult> => {
    const matchFilter: Filter<Document> = {};

    if (query.status === "active") {
        matchFilter.isActive = { $ne: false };
    } else if (query.status === "inactive") {
        matchFilter.isActive = false;
    }

    if (query.employmentStatus !== "all") {
        matchFilter.employmentStatus = query.employmentStatus;
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildTeacherLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [
                    { employeeId: regex },
                    { designation: regex },
                    { phoneNumber: regex },
                    { "user.name": regex },
                    { "user.email": regex },
                ],
            },
        });
    }

    const sortDirection = query.sortOrder === "asc" ? 1 : -1;
    const sortFieldMap: Record<ListTeachersQuery["sortBy"], string> = {
        name: "user.name",
        employeeId: "employeeId",
        joiningDate: "joiningDate",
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

    const [result] = await getCollection(COLLECTIONS.TEACHERS)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        teachers: (result?.items ?? []).map(mapTeacherDoc),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateTeacher = async (
    id: string,
    input: UpdateTeacherInput
): Promise<TeacherDetailItem> => {
    const teacherObjectId = toObjectId(id, "teacher ID");
    const teachersCol = getCollection(COLLECTIONS.TEACHERS);

    const existing = await teachersCol.findOne({ _id: teacherObjectId });
    if (!existing) {
        throw new AppError("Teacher profile not found.", 404);
    }

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.employeeId !== undefined) {
        const cleanEmployeeId = input.employeeId.trim();
        await ensureUniqueEmployeeId(cleanEmployeeId, teacherObjectId);
        updateFields.employeeId = cleanEmployeeId;
        updateFields.normalizedEmployeeId = normalizeEmployeeId(cleanEmployeeId);
    }
    if (input.designation !== undefined) {
        updateFields.designation = input.designation;
    }
    if (input.qualification !== undefined) {
        updateFields.qualification = input.qualification;
    }
    if (input.phoneNumber !== undefined) {
        updateFields.phoneNumber = input.phoneNumber;
    }
    if (input.address !== undefined) {
        updateFields.address = input.address;
    }
    if (input.joiningDate !== undefined) {
        updateFields.joiningDate = input.joiningDate;
    }
    if (input.employmentStatus !== undefined) {
        updateFields.employmentStatus = input.employmentStatus;
    }

    try {
        await teachersCol.updateOne(
            { _id: teacherObjectId },
            { $set: updateFields }
        );
    } catch (error) {
        return mapMongoDuplicateError(error);
    }

    return getTeacherById(id);
};

export const updateTeacherStatus = async (
    id: string,
    input: UpdateTeacherStatusInput
): Promise<TeacherDetailItem> => {
    const teacherObjectId = toObjectId(id, "teacher ID");

    const result = await getCollection(COLLECTIONS.TEACHERS).updateOne(
        { _id: teacherObjectId },
        {
            $set: {
                isActive: input.isActive,
                updatedAt: new Date(),
            },
        }
    );

    if (result.matchedCount === 0) {
        throw new AppError("Teacher profile not found.", 404);
    }

    return getTeacherById(id);
};

export const getTeacherFormOptions = async (): Promise<TeacherFormOptions> => {
    const [userDocs, teacherLinks] = await Promise.all([
        getCollection(COLLECTIONS.USERS)
            .find(
                { role: "teacher", isActive: { $ne: false } },
                { projection: { _id: 1, name: 1, email: 1 } }
            )
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.TEACHERS)
            .find({}, { projection: { userId: 1 } })
            .toArray(),
    ]);

    const linkedUserIds = new Set(
        teacherLinks.map((doc) => doc.userId?.toString()).filter(Boolean)
    );

    return {
        teacherUsers: userDocs.map((u) => ({
            id: u._id.toString(),
            name: String(u.name ?? ""),
            email: String(u.email ?? ""),
            hasProfile: linkedUserIds.has(u._id.toString()),
        })),
    };
};
