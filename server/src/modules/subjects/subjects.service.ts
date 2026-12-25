import { MongoServerError, ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type {
    PaginatedSubjectsResult,
    SubjectClassSummary,
    SubjectItem,
} from "./subjects.types.js";
import type {
    AssignSubjectClassesInput,
    CreateSubjectInput,
    ListSubjectsQuery,
    UpdateSubjectInput,
    UpdateSubjectStatusInput,
} from "./subjects.validation.js";

const normalizeName = (name: string): string => {
    return name.trim().replace(/\s+/g, " ").toLowerCase();
};

const normalizeCode = (code: string): string => {
    return code.trim().replace(/\s+/g, "").toUpperCase();
};

const mapMongoDuplicateError = (error: unknown): never => {
    if (error instanceof MongoServerError && error.code === 11000) {
        const keyPattern = error.keyPattern as Record<string, unknown> | undefined;
        if (keyPattern?.normalizedName || error.message.includes("normalizedName")) {
            throw new AppError("A subject with this name already exists.", 409);
        }
        if (
            keyPattern?.normalizedCode ||
            keyPattern?.code ||
            error.message.includes("normalizedCode")
        ) {
            throw new AppError("A subject with this code already exists.", 409);
        }
        throw new AppError(
            "A subject with this name or code already exists.",
            409
        );
    }
    throw error;
};

const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const toObjectId = (id: string): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError("Invalid subject ID format.", 400);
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

const mapSubjectDoc = (doc: Document): SubjectItem => {
    const classIds: string[] = Array.isArray(doc.classIds)
        ? doc.classIds
              .filter((id): id is ObjectId => id instanceof ObjectId)
              .map((id) => id.toString())
        : [];
    const classes: SubjectClassSummary[] = Array.isArray(doc.classesList)
        ? doc.classesList.map((c: Document) => ({
              id: c._id.toString(),
              name: String(c.name ?? ""),
              academicYear: String(c.academicYear ?? ""),
          }))
        : [];

    return {
        id: doc._id.toString(),
        name: String(doc.name ?? ""),
        code: String(doc.code ?? ""),
        isActive: doc.isActive !== false,
        classIds,
        classes,
        assignmentCount:
            typeof doc.assignmentCount === "number" ? doc.assignmentCount : 0,
        createdAt: toIsoOrNull(doc.createdAt),
        updatedAt: toIsoOrNull(doc.updatedAt),
    };
};

const buildSubjectCountsStages = (): Document[] => [
    {
        $lookup: {
            from: COLLECTIONS.TEACHER_ASSIGNMENTS,
            localField: "_id",
            foreignField: "subjectId",
            pipeline: [{ $project: { _id: 1 } }],
            as: "assignmentsList",
        },
    },
    {
        $lookup: {
            from: COLLECTIONS.CLASSES,
            localField: "classIds",
            foreignField: "_id",
            pipeline: [
                { $project: { _id: 1, name: 1, academicYear: 1 } },
                { $sort: { academicYear: -1, name: 1 } },
            ],
            as: "classesList",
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

const ensureUniqueSubject = async (
    name: string,
    code: string,
    excludeId?: ObjectId
): Promise<void> => {
    const subjectsCol = getCollection(COLLECTIONS.SUBJECTS);
    const normalized = normalizeName(name);
    const normCode = normalizeCode(code);

    const nameFilter: Filter<Document> = {
        $or: [
            { normalizedName: normalized },
            { name: { $regex: `^${escapeRegex(name)}$`, $options: "i" } },
        ],
    };
    if (excludeId) {
        nameFilter._id = { $ne: excludeId };
    }

    const existingName = await subjectsCol.findOne(nameFilter, {
        projection: { _id: 1 },
    });
    if (existingName) {
        throw new AppError("A subject with this name already exists.", 409);
    }

    const codeFilter: Filter<Document> = {
        $or: [
            { normalizedCode: normCode },
            { code: { $regex: `^${escapeRegex(code)}$`, $options: "i" } },
        ],
    };
    if (excludeId) {
        codeFilter._id = { $ne: excludeId };
    }

    const existingCode = await subjectsCol.findOne(codeFilter, {
        projection: { _id: 1 },
    });
    if (existingCode) {
        throw new AppError("A subject with this code already exists.", 409);
    }
};

export const getSubjectById = async (id: string): Promise<SubjectItem> => {
    const subjectObjectId = toObjectId(id);

    const docs = await getCollection(COLLECTIONS.SUBJECTS)
        .aggregate([
            { $match: { _id: subjectObjectId } },
            ...buildSubjectCountsStages(),
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Subject not found.", 404);
    }

    return mapSubjectDoc(docs[0]);
};

export const createSubject = async (
    input: CreateSubjectInput
): Promise<SubjectItem> => {
    const cleanName = input.name.trim().replace(/\s+/g, " ");
    const cleanCode = normalizeCode(input.code);

    await ensureUniqueSubject(cleanName, cleanCode);

    const now = new Date();
    try {
        const result = await getCollection(COLLECTIONS.SUBJECTS).insertOne({
            name: cleanName,
            normalizedName: normalizeName(cleanName),
            code: cleanCode,
            normalizedCode: cleanCode,
            isActive: true,
            createdAt: now,
            updatedAt: now,
        });

        return getSubjectById(result.insertedId.toString());
    } catch (error) {
        return mapMongoDuplicateError(error);
    }
};

export const listSubjects = async (
    query: ListSubjectsQuery
): Promise<PaginatedSubjectsResult> => {
    const matchFilter: Filter<Document> = {};

    if (query.status === "active") {
        matchFilter.isActive = { $ne: false };
    } else if (query.status === "inactive") {
        matchFilter.isActive = false;
    }

    if (query.classId) {
        matchFilter.classIds = toObjectId(query.classId);
    }

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        matchFilter.$or = [{ name: regex }, { code: regex }];
    }

    const sortDirection = query.sortOrder === "asc" ? 1 : -1;
    const skip = (query.page - 1) * query.limit;

    const [aggregateResult] = await getCollection(COLLECTIONS.SUBJECTS)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>([
            { $match: matchFilter },
            {
                $sort: {
                    [query.sortBy]: sortDirection,
                    _id: sortDirection,
                },
            },
            {
                $facet: {
                    metadata: [{ $count: "total" }],
                    items: [
                        { $skip: skip },
                        { $limit: query.limit },
                        ...buildSubjectCountsStages(),
                    ],
                },
            },
        ])
        .toArray();

    const total = aggregateResult?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        subjects: (aggregateResult?.items ?? []).map(mapSubjectDoc),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateSubject = async (
    id: string,
    input: UpdateSubjectInput
): Promise<SubjectItem> => {
    const subjectObjectId = toObjectId(id);
    const subjectsCol = getCollection(COLLECTIONS.SUBJECTS);

    const existing = await subjectsCol.findOne({ _id: subjectObjectId });
    if (!existing) {
        throw new AppError("Subject not found.", 404);
    }

    const nextName =
        input.name !== undefined
            ? input.name.trim().replace(/\s+/g, " ")
            : String(existing.name ?? "");
    const nextCode =
        input.code !== undefined
            ? normalizeCode(input.code)
            : String(existing.code ?? "");

    await ensureUniqueSubject(nextName, nextCode, subjectObjectId);

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.name !== undefined) {
        updateFields.name = nextName;
        updateFields.normalizedName = normalizeName(nextName);
    }
    if (input.code !== undefined) {
        updateFields.code = nextCode;
        updateFields.normalizedCode = nextCode;
    }

    try {
        await subjectsCol.updateOne(
            { _id: subjectObjectId },
            { $set: updateFields }
        );
    } catch (error) {
        return mapMongoDuplicateError(error);
    }

    return getSubjectById(id);
};

export const updateSubjectStatus = async (
    id: string,
    input: UpdateSubjectStatusInput
): Promise<SubjectItem> => {
    const subjectObjectId = toObjectId(id);

    const result = await getCollection(COLLECTIONS.SUBJECTS).updateOne(
        { _id: subjectObjectId },
        {
            $set: {
                isActive: input.isActive,
                updatedAt: new Date(),
            },
        }
    );

    if (result.matchedCount === 0) {
        throw new AppError("Subject not found.", 404);
    }

    return getSubjectById(id);
};

export const assignSubjectClasses = async (
    id: string,
    input: AssignSubjectClassesInput
): Promise<SubjectItem> => {
    const subjectObjectId = toObjectId(id);
    const subjectsCol = getCollection(COLLECTIONS.SUBJECTS);

    const existingSubject = await subjectsCol.findOne(
        { _id: subjectObjectId },
        { projection: { _id: 1 } }
    );
    if (!existingSubject) {
        throw new AppError("Subject not found.", 404);
    }

    const uniqueClassObjectIds = Array.from(new Set(input.classIds)).map(
        (cid) => new ObjectId(cid)
    );

    if (uniqueClassObjectIds.length > 0) {
        const existingClasses = await getCollection(COLLECTIONS.CLASSES)
            .find({ _id: { $in: uniqueClassObjectIds } })
            .project({ _id: 1 })
            .toArray();

        if (existingClasses.length !== uniqueClassObjectIds.length) {
            throw new AppError(
                "One or more selected classes do not exist.",
                400
            );
        }
    }

    await subjectsCol.updateOne(
        { _id: subjectObjectId },
        {
            $set: {
                classIds: uniqueClassObjectIds,
                updatedAt: new Date(),
            },
        }
    );

    return getSubjectById(id);
};

export const deleteSubject = async (id: string): Promise<{ id: string }> => {
    const subjectObjectId = toObjectId(id);
    const subjectsCol = getCollection(COLLECTIONS.SUBJECTS);

    const existing = await subjectsCol.findOne(
        { _id: subjectObjectId },
        { projection: { _id: 1 } }
    );
    if (!existing) {
        throw new AppError("Subject not found.", 404);
    }

    const [
        teacherAssignmentRef,
        dailyDiaryRef,
        homeworkRef,
        examRef,
        resultRef,
        studyPlanRef,
        timetableRef,
    ] = await Promise.all([
        getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS).findOne(
            { subjectId: subjectObjectId },
            { projection: { _id: 1 } }
        ),
        getCollection(COLLECTIONS.DAILY_DIARIES).findOne(
            { subjectId: subjectObjectId },
            { projection: { _id: 1 } }
        ),
        getCollection(COLLECTIONS.HOMEWORK).findOne(
            { subjectId: subjectObjectId },
            { projection: { _id: 1 } }
        ),
        getCollection(COLLECTIONS.EXAMS).findOne(
            { subjectIds: subjectObjectId },
            { projection: { _id: 1 } }
        ),
        getCollection(COLLECTIONS.RESULTS).findOne(
            { subjectId: subjectObjectId },
            { projection: { _id: 1 } }
        ),
        getCollection(COLLECTIONS.STUDY_PLANS).findOne(
            { subjectId: subjectObjectId },
            { projection: { _id: 1 } }
        ),
        getCollection(COLLECTIONS.TIMETABLES).findOne(
            { subjectId: subjectObjectId },
            { projection: { _id: 1 } }
        ),
    ]);

    const usedIn: string[] = [];
    if (teacherAssignmentRef) usedIn.push("teacher assignments");
    if (dailyDiaryRef) usedIn.push("daily diaries");
    if (homeworkRef) usedIn.push("homework");
    if (examRef) usedIn.push("exams");
    if (resultRef) usedIn.push("results");
    if (studyPlanRef) usedIn.push("study plans");
    if (timetableRef) usedIn.push("timetables");

    if (usedIn.length > 0) {
        throw new AppError(
            `Cannot delete subject because it is currently in use by ${usedIn.join(", ")}. You can deactivate it instead.`,
            409
        );
    }

    const result = await subjectsCol.deleteOne({ _id: subjectObjectId });
    if (result.deletedCount === 0) {
        throw new AppError("Subject not found.", 404);
    }

    return { id };
};
