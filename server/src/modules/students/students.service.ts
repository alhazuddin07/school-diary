import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type {
    PaginatedStudentsResult,
    StudentFormOptions,
    StudentListItem,
} from "./students.types.js";
import type {
    CreateStudentInput,
    ListStudentsQuery,
    UpdateStudentInput,
    UpdateStudentStatusInput,
} from "./students.validation.js";

const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

const toObjectId = (id: string, label: string = "ID"): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
    }
    return new ObjectId(id);
};

const mapAggregatedStudent = (doc: Document): StudentListItem => {
    return {
        id: doc._id.toString(),
        userId: doc.userId.toString(),
        name: String(doc.user?.name ?? "Unknown Student"),
        email: String(doc.user?.email ?? ""),
        studentId: String(doc.studentId ?? ""),
        classId: doc.classId.toString(),
        className: typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
        sectionId: doc.sectionId.toString(),
        sectionName:
            typeof doc.sectionDoc?.name === "string" ? doc.sectionDoc.name : null,
        rollNumber: typeof doc.rollNumber === "number" ? doc.rollNumber : 0,
        dateOfBirth: toIsoOrNull(doc.dateOfBirth),
        gender: typeof doc.gender === "string" ? doc.gender : null,
        address: typeof doc.address === "string" ? doc.address : null,
        admissionDate: toIsoOrNull(doc.admissionDate),
        isActive: doc.isActive !== false,
        createdAt: toIsoOrNull(doc.createdAt),
        updatedAt: toIsoOrNull(doc.updatedAt),
    };
};

const buildStudentLookupStages = (): Document[] => [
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
            from: COLLECTIONS.CLASSES,
            localField: "classId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1 } }],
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
];

const validateClassAndSection = async (
    classObjectId: ObjectId,
    sectionObjectId: ObjectId,
    requireActive: boolean = true
): Promise<void> => {
    const [classDoc, sectionDoc] = await Promise.all([
        getCollection(COLLECTIONS.CLASSES).findOne({ _id: classObjectId }),
        getCollection(COLLECTIONS.SECTIONS).findOne({ _id: sectionObjectId }),
    ]);

    if (!classDoc) {
        throw new AppError("Selected class was not found.", 404);
    }

    if (!sectionDoc) {
        throw new AppError("Selected section was not found.", 404);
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

    if (requireActive) {
        if (classDoc.isActive === false) {
            throw new AppError(
                "Inactive classes cannot be assigned to student profiles.",
                400
            );
        }
        if (sectionDoc.isActive === false) {
            throw new AppError(
                "Inactive sections cannot be assigned to student profiles.",
                400
            );
        }
    }
};

const ensureUniqueStudentId = async (
    studentId: string,
    excludeId?: ObjectId
): Promise<void> => {
    const filter: Filter<Document> = {
        studentId: { $regex: `^${escapeRegex(studentId)}$`, $options: "i" },
    };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    const existing = await getCollection(COLLECTIONS.STUDENTS).findOne(filter, {
        projection: { _id: 1 },
    });

    if (existing) {
        throw new AppError("A student with this Student ID already exists.", 409);
    }
};

const ensureUniqueRollNumber = async (
    classObjectId: ObjectId,
    sectionObjectId: ObjectId,
    rollNumber: number,
    excludeId?: ObjectId
): Promise<void> => {
    const filter: Filter<Document> = {
        classId: classObjectId,
        sectionId: sectionObjectId,
        rollNumber,
    };

    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    const existing = await getCollection(COLLECTIONS.STUDENTS).findOne(filter, {
        projection: { _id: 1 },
    });

    if (existing) {
        throw new AppError(
            "A student with this roll number already exists in the selected class and section.",
            409
        );
    }
};

export const getStudentById = async (id: string): Promise<StudentListItem> => {
    const studentObjectId = toObjectId(id, "student ID");

    const docs = await getCollection(COLLECTIONS.STUDENTS)
        .aggregate([
            { $match: { _id: studentObjectId } },
            ...buildStudentLookupStages(),
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Student profile not found.", 404);
    }

    return mapAggregatedStudent(docs[0]);
};

export const createStudent = async (
    input: CreateStudentInput
): Promise<StudentListItem> => {
    const userObjectId = toObjectId(input.userId, "userId");
    const classObjectId = toObjectId(input.classId, "classId");
    const sectionObjectId = toObjectId(input.sectionId, "sectionId");

    const usersCol = getCollection(COLLECTIONS.USERS);
    const studentsCol = getCollection(COLLECTIONS.STUDENTS);

    const user = await usersCol.findOne(
        { _id: userObjectId },
        { projection: { _id: 1, role: 1 } }
    );

    if (!user) {
        throw new AppError("Selected user account was not found.", 404);
    }

    if (user.role !== "student") {
        throw new AppError(
            "Only users with the 'student' role can be linked to a student profile.",
            400
        );
    }

    const existingProfile = await studentsCol.findOne(
        { userId: userObjectId },
        { projection: { _id: 1 } }
    );

    if (existingProfile) {
        throw new AppError(
            "This user already has an existing student profile.",
            409
        );
    }

    await validateClassAndSection(classObjectId, sectionObjectId);
    await ensureUniqueStudentId(input.studentId);
    await ensureUniqueRollNumber(classObjectId, sectionObjectId, input.rollNumber);

    const now = new Date();
    const documentToInsert: Document = {
        userId: userObjectId,
        studentId: input.studentId,
        classId: classObjectId,
        sectionId: sectionObjectId,
        rollNumber: input.rollNumber,
        isActive: true,
        createdAt: now,
        updatedAt: now,
    };

    if (input.dateOfBirth !== undefined) {
        documentToInsert.dateOfBirth = input.dateOfBirth;
    }
    if (input.gender !== undefined) {
        documentToInsert.gender = input.gender;
    }
    if (input.address !== undefined) {
        documentToInsert.address = input.address;
    }
    if (input.admissionDate !== undefined) {
        documentToInsert.admissionDate = input.admissionDate;
    }

    const insertResult = await studentsCol.insertOne(documentToInsert);

    return getStudentById(insertResult.insertedId.toString());
};

export const listStudents = async (
    query: ListStudentsQuery
): Promise<PaginatedStudentsResult> => {
    const matchFilter: Filter<Document> = {};

    if (query.classId) {
        matchFilter.classId = toObjectId(query.classId, "classId");
    }

    if (query.sectionId) {
        matchFilter.sectionId = toObjectId(query.sectionId, "sectionId");
    }

    if (query.status === "active") {
        matchFilter.isActive = { $ne: false };
    } else if (query.status === "inactive") {
        matchFilter.isActive = false;
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildStudentLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [
                    { studentId: regex },
                    { "user.name": regex },
                    { "user.email": regex },
                ],
            },
        });
    }

    const sortDirection = query.sortOrder === "asc" ? 1 : -1;
    const sortFieldMap: Record<ListStudentsQuery["sortBy"], string> = {
        name: "user.name",
        studentId: "studentId",
        rollNumber: "rollNumber",
        admissionDate: "admissionDate",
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

    const [result] = await getCollection(COLLECTIONS.STUDENTS)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        students: (result?.items ?? []).map(mapAggregatedStudent),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateStudent = async (
    id: string,
    input: UpdateStudentInput
): Promise<StudentListItem> => {
    const studentObjectId = toObjectId(id, "student ID");
    const studentsCol = getCollection(COLLECTIONS.STUDENTS);

    const existing = await studentsCol.findOne({ _id: studentObjectId });
    if (!existing) {
        throw new AppError("Student profile not found.", 404);
    }

    const effectiveClassId = input.classId
        ? toObjectId(input.classId, "classId")
        : (existing.classId as ObjectId);
    const effectiveSectionId = input.sectionId
        ? toObjectId(input.sectionId, "sectionId")
        : (existing.sectionId as ObjectId);
    const effectiveRollNumber =
        input.rollNumber !== undefined
            ? input.rollNumber
            : (existing.rollNumber as number);

    if (input.classId || input.sectionId) {
        const classChanged =
            input.classId !== undefined &&
            !(existing.classId as ObjectId).equals(effectiveClassId);
        const sectionChanged =
            input.sectionId !== undefined &&
            !(existing.sectionId as ObjectId).equals(effectiveSectionId);

        await validateClassAndSection(
            effectiveClassId,
            effectiveSectionId,
            classChanged || sectionChanged
        );
    }

    if (input.studentId !== undefined) {
        await ensureUniqueStudentId(input.studentId, studentObjectId);
    }

    if (
        input.classId !== undefined ||
        input.sectionId !== undefined ||
        input.rollNumber !== undefined
    ) {
        await ensureUniqueRollNumber(
            effectiveClassId,
            effectiveSectionId,
            effectiveRollNumber,
            studentObjectId
        );
    }

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.studentId !== undefined) {
        updateFields.studentId = input.studentId;
    }
    if (input.classId !== undefined) {
        updateFields.classId = effectiveClassId;
    }
    if (input.sectionId !== undefined) {
        updateFields.sectionId = effectiveSectionId;
    }
    if (input.rollNumber !== undefined) {
        updateFields.rollNumber = input.rollNumber;
    }
    if (input.dateOfBirth !== undefined) {
        updateFields.dateOfBirth = input.dateOfBirth;
    }
    if (input.gender !== undefined) {
        updateFields.gender = input.gender;
    }
    if (input.address !== undefined) {
        updateFields.address = input.address;
    }
    if (input.admissionDate !== undefined) {
        updateFields.admissionDate = input.admissionDate;
    }

    await studentsCol.updateOne(
        { _id: studentObjectId },
        { $set: updateFields }
    );

    return getStudentById(id);
};

export const updateStudentStatus = async (
    id: string,
    input: UpdateStudentStatusInput
): Promise<StudentListItem> => {
    const studentObjectId = toObjectId(id, "student ID");
    const studentsCol = getCollection(COLLECTIONS.STUDENTS);

    const result = await studentsCol.updateOne(
        { _id: studentObjectId },
        {
            $set: {
                isActive: input.isActive,
                updatedAt: new Date(),
            },
        }
    );

    if (result.matchedCount === 0) {
        throw new AppError("Student profile not found.", 404);
    }

    return getStudentById(id);
};

export const getStudentFormOptions = async (): Promise<StudentFormOptions> => {
    const [userDocs, studentLinks, classDocs, sectionDocs] = await Promise.all([
        getCollection(COLLECTIONS.USERS)
            .find(
                { role: "student", isActive: { $ne: false } },
                { projection: { _id: 1, name: 1, email: 1 } }
            )
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.STUDENTS)
            .find({}, { projection: { userId: 1 } })
            .toArray(),
        getCollection(COLLECTIONS.CLASSES)
            .find({})
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.SECTIONS)
            .find({})
            .sort({ name: 1 })
            .toArray(),
    ]);

    const linkedUserIds = new Set(
        studentLinks.map((doc) => doc.userId?.toString()).filter(Boolean)
    );

    return {
        studentUsers: userDocs.map((u) => ({
            id: u._id.toString(),
            name: String(u.name ?? ""),
            email: String(u.email ?? ""),
            hasProfile: linkedUserIds.has(u._id.toString()),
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
    };
};
