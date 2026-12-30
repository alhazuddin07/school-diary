import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import {
    STUDY_PLAN_PRIORITIES,
    STUDY_PLAN_STATUSES,
    type PaginatedStudyPlansResult,
    type StudyPlanFormOptions,
    type StudyPlanItem,
    type StudyPlanPriority,
    type StudyPlanStatus,
} from "./study-plans.types.js";
import type {
    CreateStudyPlanInput,
    ListStudyPlansQuery,
    UpdateStudyPlanInput,
    UpdateStudyPlanStatusInput,
} from "./study-plans.validation.js";

const toObjectId = (id: string, label: string = "ID"): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
    }
    return new ObjectId(id);
};

const toDateFromKey = (dateKey: string): Date => {
    return new Date(`${dateKey}T00:00:00.000Z`);
};

const toDateKey = (val: unknown): string => {
    if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
        return val;
    }
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
        return val.toISOString().slice(0, 10);
    }
    return "";
};

const toIsoOrNull = (val: unknown): string | null => {
    if (val instanceof Date) {
        return val.toISOString();
    }
    if (typeof val === "string") {
        const parsed = new Date(val);
        return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
    }
    return null;
};

const normalizeStatus = (val: unknown): StudyPlanStatus => {
    return typeof val === "string" &&
        (STUDY_PLAN_STATUSES as readonly string[]).includes(val)
        ? (val as StudyPlanStatus)
        : "pending";
};

const normalizePriority = (val: unknown): StudyPlanPriority => {
    return typeof val === "string" &&
        (STUDY_PLAN_PRIORITIES as readonly string[]).includes(val)
        ? (val as StudyPlanPriority)
        : "medium";
};

const getActiveStudentProfile = async (
    userId: string
): Promise<Document | null> => {
    const userObjectId = toObjectId(userId, "user ID");
    const student = await getCollection(COLLECTIONS.STUDENTS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, classId: 1, sectionId: 1, isActive: 1 } }
    );
    return student;
};

const requireActiveStudentProfile = async (userId: string): Promise<Document> => {
    const student = await getActiveStudentProfile(userId);
    if (!student || student.isActive === false) {
        throw new AppError(
            "An active student profile is required to manage study plans.",
            403
        );
    }
    return student;
};

const ensureSubjectActive = async (subjectObjectId: ObjectId): Promise<void> => {
    const subject = await getCollection(COLLECTIONS.SUBJECTS).findOne(
        { _id: subjectObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );
    if (!subject) {
        throw new AppError("Selected subject was not found.", 404);
    }
    if (subject.isActive === false) {
        throw new AppError(
            "Selected subject is inactive and cannot be assigned.",
            400
        );
    }
};

const buildStudyPlanLookupStages = (): Document[] => [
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
];

const mapStudyPlanDoc = (doc: Document): StudyPlanItem => ({
    id: doc._id.toString(),
    studentId: doc.studentId.toString(),
    subjectId: doc.subjectId.toString(),
    subjectName: String(doc.subjectDoc?.name ?? "Unknown Subject"),
    subjectCode: String(doc.subjectDoc?.code ?? ""),
    title: String(doc.title ?? ""),
    description:
        typeof doc.description === "string" && doc.description.trim().length > 0
            ? doc.description
            : null,
    date: toIsoOrNull(doc.date) ?? new Date().toISOString(),
    dateKey: toDateKey(doc.dateKey ?? doc.date),
    startTime: String(doc.startTime ?? ""),
    endTime: String(doc.endTime ?? ""),
    priority: normalizePriority(doc.priority),
    status: normalizeStatus(doc.status),
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

const getStudyPlanByIdInternal = async (
    id: ObjectId
): Promise<StudyPlanItem> => {
    const docs = await getCollection(COLLECTIONS.STUDY_PLANS)
        .aggregate([{ $match: { _id: id } }, ...buildStudyPlanLookupStages()])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Study plan not found.", 404);
    }

    return mapStudyPlanDoc(docs[0]);
};

export const getStudyPlanFormOptions = async (
    userId: string
): Promise<StudyPlanFormOptions> => {
    const student = await getActiveStudentProfile(userId);
    if (!student) {
        return { hasProfile: false, isActive: false, subjects: [] };
    }
    if (student.isActive === false) {
        return { hasProfile: true, isActive: false, subjects: [] };
    }

    const subjectDocs = await getCollection(COLLECTIONS.SUBJECTS)
        .find(
            { isActive: { $ne: false } },
            { projection: { _id: 1, name: 1, code: 1 } }
        )
        .sort({ name: 1 })
        .toArray();

    return {
        hasProfile: true,
        isActive: true,
        subjects: subjectDocs.map((s) => ({
            id: s._id.toString(),
            name: String(s.name ?? ""),
            code: String(s.code ?? ""),
        })),
    };
};

export const createStudyPlan = async (
    userId: string,
    input: CreateStudyPlanInput
): Promise<StudyPlanItem> => {
    const student = await requireActiveStudentProfile(userId);
    const subjectObjectId = toObjectId(input.subjectId, "subjectId");

    await ensureSubjectActive(subjectObjectId);

    const now = new Date();
    const doc: Document = {
        studentId: student._id,
        subjectId: subjectObjectId,
        title: input.title.trim(),
        date: toDateFromKey(input.date),
        dateKey: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        priority: input.priority,
        status: input.status,
        createdAt: now,
        updatedAt: now,
    };

    if (input.description && input.description.trim().length > 0) {
        doc.description = input.description.trim();
    }

    const result = await getCollection(COLLECTIONS.STUDY_PLANS).insertOne(doc);
    return getStudyPlanByIdInternal(result.insertedId);
};

export const listStudyPlans = async (
    userId: string,
    query: ListStudyPlansQuery
): Promise<PaginatedStudyPlansResult> => {
    const student = await getActiveStudentProfile(userId);
    if (!student || student.isActive === false) {
        return {
            plans: [],
            summary: { total: 0, pending: 0, completed: 0 },
            pagination: {
                page: query.page,
                limit: query.limit,
                total: 0,
                totalPages: 1,
            },
        };
    }

    const baseFilter: Filter<Document> = {
        studentId: student._id,
    };

    const matchFilter: Filter<Document> = { ...baseFilter };

    if (query.date) {
        const d = toDateFromKey(query.date);
        const nextDay = new Date(d);
        nextDay.setUTCDate(nextDay.getUTCDate() + 1);
        matchFilter.date = { $gte: d, $lt: nextDay };
    }

    if (query.subjectId) {
        matchFilter.subjectId = toObjectId(query.subjectId, "subjectId");
    }

    if (query.status !== "all") {
        matchFilter.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;

    const [aggregateResult, statusCounts] = await Promise.all([
        getCollection(COLLECTIONS.STUDY_PLANS)
            .aggregate<{
                metadata: { total: number }[];
                items: Document[];
            }>([
                { $match: matchFilter },
                { $sort: { date: 1, startTime: 1, _id: 1 } },
                {
                    $facet: {
                        metadata: [{ $count: "total" }],
                        items: [
                            { $skip: skip },
                            { $limit: query.limit },
                            ...buildStudyPlanLookupStages(),
                        ],
                    },
                },
            ])
            .toArray(),
        getCollection(COLLECTIONS.STUDY_PLANS)
            .aggregate<{ _id: string; count: number }>([
                { $match: baseFilter },
                { $group: { _id: "$status", count: { $sum: 1 } } },
            ])
            .toArray(),
    ]);

    let pending = 0;
    let completed = 0;
    for (const row of statusCounts) {
        if (row._id === "pending") pending = row.count;
        else if (row._id === "completed") completed = row.count;
    }

    const total = aggregateResult[0]?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        plans: (aggregateResult[0]?.items ?? []).map(mapStudyPlanDoc),
        summary: {
            total: pending + completed,
            pending,
            completed,
        },
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateStudyPlan = async (
    userId: string,
    id: string,
    input: UpdateStudyPlanInput
): Promise<StudyPlanItem> => {
    const student = await requireActiveStudentProfile(userId);
    const planObjectId = toObjectId(id, "study plan ID");
    const col = getCollection(COLLECTIONS.STUDY_PLANS);

    const existing = await col.findOne({ _id: planObjectId });
    if (!existing) {
        throw new AppError("Study plan not found.", 404);
    }

    if (
        !(existing.studentId instanceof ObjectId) ||
        !existing.studentId.equals(student._id)
    ) {
        throw new AppError(
            "You can only modify your own study plans.",
            403
        );
    }

    const nextStartTime = input.startTime ?? String(existing.startTime ?? "");
    const nextEndTime = input.endTime ?? String(existing.endTime ?? "");
    if (nextEndTime <= nextStartTime) {
        throw new AppError("End time must be later than start time.", 400);
    }

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.subjectId !== undefined) {
        const subjectObjectId = toObjectId(input.subjectId, "subjectId");
        await ensureSubjectActive(subjectObjectId);
        updateFields.subjectId = subjectObjectId;
    }
    if (input.title !== undefined) updateFields.title = input.title.trim();
    if (input.date !== undefined) {
        updateFields.date = toDateFromKey(input.date);
        updateFields.dateKey = input.date;
    }
    if (input.startTime !== undefined) updateFields.startTime = input.startTime;
    if (input.endTime !== undefined) updateFields.endTime = input.endTime;
    if (input.priority !== undefined) updateFields.priority = input.priority;
    if (input.status !== undefined) updateFields.status = input.status;

    const unsetFields: Document = {};
    if (input.description !== undefined) {
        const trimmed = input.description.trim();
        if (trimmed.length > 0) {
            updateFields.description = trimmed;
        } else {
            unsetFields.description = "";
        }
    }

    const updateOp: Document = { $set: updateFields };
    if (Object.keys(unsetFields).length > 0) {
        updateOp.$unset = unsetFields;
    }

    await col.updateOne({ _id: planObjectId }, updateOp);

    return getStudyPlanByIdInternal(planObjectId);
};

export const updateStudyPlanStatus = async (
    userId: string,
    id: string,
    input: UpdateStudyPlanStatusInput
): Promise<StudyPlanItem> => {
    const student = await requireActiveStudentProfile(userId);
    const planObjectId = toObjectId(id, "study plan ID");
    const col = getCollection(COLLECTIONS.STUDY_PLANS);

    const existing = await col.findOne(
        { _id: planObjectId },
        { projection: { studentId: 1 } }
    );
    if (!existing) {
        throw new AppError("Study plan not found.", 404);
    }

    if (
        !(existing.studentId instanceof ObjectId) ||
        !existing.studentId.equals(student._id)
    ) {
        throw new AppError(
            "You can only update your own study plans.",
            403
        );
    }

    await col.updateOne(
        { _id: planObjectId },
        {
            $set: {
                status: input.status,
                updatedAt: new Date(),
            },
        }
    );

    return getStudyPlanByIdInternal(planObjectId);
};

export const deleteStudyPlan = async (
    userId: string,
    id: string
): Promise<{ id: string }> => {
    const student = await requireActiveStudentProfile(userId);
    const planObjectId = toObjectId(id, "study plan ID");
    const col = getCollection(COLLECTIONS.STUDY_PLANS);

    const existing = await col.findOne(
        { _id: planObjectId },
        { projection: { studentId: 1 } }
    );
    if (!existing) {
        throw new AppError("Study plan not found.", 404);
    }

    if (
        !(existing.studentId instanceof ObjectId) ||
        !existing.studentId.equals(student._id)
    ) {
        throw new AppError(
            "You can only delete your own study plans.",
            403
        );
    }

    await col.deleteOne({ _id: planObjectId });
    return { id };
};
