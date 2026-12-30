import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import type { AuthenticatedUser } from "../../types/auth.types.js";
import AppError from "../../utils/app-error.js";
import {
    LEAVE_STATUSES,
    type LeaveApplicationItem,
    type LeaveStatus,
    type PaginatedLeaveApplicationsResult,
} from "./leaves.types.js";
import type {
    CreateLeaveApplicationInput,
    ListLeaveApplicationsQuery,
    ReviewLeaveApplicationInput,
} from "./leaves.validation.js";

const toObjectId = (id: string, label: string = "ID"): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
    }
    return new ObjectId(id);
};

const toDateFromKey = (dateKey: string): Date => {
    return new Date(`${dateKey}T00:00:00.000Z`);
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

const toDateKey = (val: unknown): string => {
    if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
        return val;
    }
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
        return val.toISOString().slice(0, 10);
    }
    return "";
};

const normalizeStatus = (val: unknown): LeaveStatus => {
    return typeof val === "string" &&
        (LEAVE_STATUSES as readonly string[]).includes(val)
        ? (val as LeaveStatus)
        : "pending";
};

const getParentActiveLinkedStudentIds = async (
    userId: string
): Promise<{
    hasProfile: boolean;
    isActive: boolean;
    studentIds: ObjectId[];
}> => {
    const userObjectId = toObjectId(userId, "user ID");
    const parent = await getCollection(COLLECTIONS.PARENTS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );

    if (!parent) {
        return { hasProfile: false, isActive: false, studentIds: [] };
    }
    if (parent.isActive === false) {
        return { hasProfile: true, isActive: false, studentIds: [] };
    }

    const links = await getCollection(COLLECTIONS.PARENT_STUDENTS)
        .find({ parentId: parent._id }, { projection: { studentId: 1 } })
        .toArray();

    const candidateIds = links
        .map((l) => l.studentId)
        .filter((id): id is ObjectId => id instanceof ObjectId);

    if (candidateIds.length === 0) {
        return { hasProfile: true, isActive: true, studentIds: [] };
    }

    const activeStudents = await getCollection(COLLECTIONS.STUDENTS)
        .find(
            { _id: { $in: candidateIds }, isActive: { $ne: false } },
            { projection: { _id: 1 } }
        )
        .toArray();

    return {
        hasProfile: true,
        isActive: true,
        studentIds: activeStudents.map((s) => s._id),
    };
};

const getTeacherAssignedPairs = async (
    userId: string
): Promise<{ classId: ObjectId; sectionId: ObjectId }[] | null> => {
    const userObjectId = toObjectId(userId, "user ID");
    const teacher = await getCollection(COLLECTIONS.TEACHERS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );

    if (!teacher || teacher.isActive === false) {
        return null;
    }

    const assignments = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
        .find(
            { teacherId: teacher._id },
            { projection: { classId: 1, sectionId: 1 } }
        )
        .toArray();

    const seen = new Set<string>();
    const pairs: { classId: ObjectId; sectionId: ObjectId }[] = [];
    for (const a of assignments) {
        if (a.classId instanceof ObjectId && a.sectionId instanceof ObjectId) {
            const key = `${a.classId.toString()}:${a.sectionId.toString()}`;
            if (!seen.has(key)) {
                seen.add(key);
                pairs.push({ classId: a.classId, sectionId: a.sectionId });
            }
        }
    }

    return pairs;
};

const buildLeaveLookupStages = (): Document[] => [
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
    {
        $lookup: {
            from: COLLECTIONS.USERS,
            localField: "submittedBy",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1 } }],
            as: "submittedByUser",
        },
    },
    {
        $unwind: {
            path: "$submittedByUser",
            preserveNullAndEmptyArrays: true,
        },
    },
    {
        $lookup: {
            from: COLLECTIONS.USERS,
            localField: "reviewedBy",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1 } }],
            as: "reviewedByUser",
        },
    },
    { $unwind: { path: "$reviewedByUser", preserveNullAndEmptyArrays: true } },
];

const mapLeaveDoc = (doc: Document): LeaveApplicationItem => ({
    id: doc._id.toString(),
    studentId: doc.studentId.toString(),
    studentCode: String(doc.studentDoc?.studentId ?? ""),
    studentName: String(doc.studentUser?.name ?? "Unknown Student"),
    className: typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
    sectionName:
        typeof doc.sectionDoc?.name === "string" ? doc.sectionDoc.name : null,
    rollNumber:
        typeof doc.studentDoc?.rollNumber === "number"
            ? doc.studentDoc.rollNumber
            : 0,
    submittedBy: doc.submittedBy.toString(),
    submittedByName:
        typeof doc.submittedByUser?.name === "string"
            ? doc.submittedByUser.name
            : null,
    startDate: toIsoOrNull(doc.startDate) ?? new Date().toISOString(),
    endDate: toIsoOrNull(doc.endDate) ?? new Date().toISOString(),
    startDateKey: toDateKey(doc.startDateKey ?? doc.startDate),
    endDateKey: toDateKey(doc.endDateKey ?? doc.endDate),
    reason: String(doc.reason ?? ""),
    description:
        typeof doc.description === "string" && doc.description.trim().length > 0
            ? doc.description
            : null,
    status: normalizeStatus(doc.status),
    reviewedBy:
        doc.reviewedBy instanceof ObjectId ? doc.reviewedBy.toString() : null,
    reviewedByName:
        typeof doc.reviewedByUser?.name === "string"
            ? doc.reviewedByUser.name
            : null,
    reviewerRemarks:
        typeof doc.reviewerRemarks === "string" &&
        doc.reviewerRemarks.trim().length > 0
            ? doc.reviewerRemarks
            : null,
    reviewedAt: toIsoOrNull(doc.reviewedAt),
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

const getLeaveByIdInternal = async (
    id: ObjectId
): Promise<LeaveApplicationItem> => {
    const docs = await getCollection(COLLECTIONS.LEAVE_APPLICATIONS)
        .aggregate([{ $match: { _id: id } }, ...buildLeaveLookupStages()])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Leave application not found.", 404);
    }

    return mapLeaveDoc(docs[0]);
};

export const createLeaveApplication = async (
    user: AuthenticatedUser,
    input: CreateLeaveApplicationInput
): Promise<LeaveApplicationItem> => {
    const userObjectId = toObjectId(user.id, "user ID");
    let targetStudentId: ObjectId;

    if (user.role === "parent") {
        if (!input.studentId) {
            throw new AppError("Please select a child for the leave application.", 400);
        }

        const requestedStudentId = toObjectId(input.studentId, "studentId");
        const { hasProfile, isActive, studentIds } =
            await getParentActiveLinkedStudentIds(user.id);

        if (!hasProfile || !isActive) {
            throw new AppError(
                "An active parent profile is required to submit leave applications.",
                403
            );
        }

        if (!studentIds.some((id) => id.equals(requestedStudentId))) {
            throw new AppError(
                "You can only submit leave applications for your own active linked children.",
                403
            );
        }

        targetStudentId = requestedStudentId;
    } else if (user.role === "student") {
        const student = await getCollection(COLLECTIONS.STUDENTS).findOne(
            { userId: userObjectId, isActive: { $ne: false } },
            { projection: { _id: 1 } }
        );
        if (!student) {
            throw new AppError(
                "An active student profile is required to submit leave applications.",
                403
            );
        }

        if (input.studentId) {
            const requestedStudentId = toObjectId(input.studentId, "studentId");
            if (!student._id.equals(requestedStudentId)) {
                throw new AppError(
                    "You can only submit leave applications for yourself.",
                    403
                );
            }
        }

        targetStudentId = student._id;
    } else {
        throw new AppError(
            "You do not have permission to submit leave applications.",
            403
        );
    }

    const now = new Date();
    const doc: Document = {
        studentId: targetStudentId,
        submittedBy: userObjectId,
        startDate: toDateFromKey(input.startDate),
        endDate: toDateFromKey(input.endDate),
        startDateKey: input.startDate,
        endDateKey: input.endDate,
        reason: input.reason.trim(),
        status: "pending",
        createdAt: now,
        updatedAt: now,
    };

    if (input.description && input.description.trim().length > 0) {
        doc.description = input.description.trim();
    }

    const result = await getCollection(COLLECTIONS.LEAVE_APPLICATIONS).insertOne(
        doc
    );

    return getLeaveByIdInternal(result.insertedId);
};

export const listLeaveApplications = async (
    user: AuthenticatedUser,
    query: ListLeaveApplicationsQuery
): Promise<PaginatedLeaveApplicationsResult> => {
    const matchFilter: Filter<Document> = {};
    let empty = false;

    if (user.role === "parent") {
        const { hasProfile, isActive, studentIds } =
            await getParentActiveLinkedStudentIds(user.id);

        if (!hasProfile || !isActive || studentIds.length === 0) {
            empty = true;
        } else if (query.studentId) {
            const requestedId = toObjectId(query.studentId, "studentId");
            if (!studentIds.some((id) => id.equals(requestedId))) {
                throw new AppError(
                    "You do not have access to this student's leave applications.",
                    403
                );
            }
            matchFilter.studentId = requestedId;
        } else {
            matchFilter.studentId = { $in: studentIds };
        }
    } else if (user.role === "student") {
        const userObjectId = toObjectId(user.id, "user ID");
        const student = await getCollection(COLLECTIONS.STUDENTS).findOne(
            { userId: userObjectId, isActive: { $ne: false } },
            { projection: { _id: 1 } }
        );
        if (!student) {
            empty = true;
        } else {
            if (query.studentId) {
                const requestedId = toObjectId(query.studentId, "studentId");
                if (!student._id.equals(requestedId)) {
                    throw new AppError(
                        "You can only view your own leave applications.",
                        403
                    );
                }
            }
            matchFilter.studentId = student._id;
        }
    } else if (user.role === "teacher") {
        const pairs = await getTeacherAssignedPairs(user.id);
        if (!pairs || pairs.length === 0) {
            empty = true;
        } else {
            const assignedStudents = await getCollection(COLLECTIONS.STUDENTS)
                .find(
                    { $or: pairs, isActive: { $ne: false } },
                    { projection: { _id: 1 } }
                )
                .toArray();
            const assignedIds = assignedStudents.map((s) => s._id);

            if (assignedIds.length === 0) {
                empty = true;
            } else if (query.studentId) {
                const requestedId = toObjectId(query.studentId, "studentId");
                if (!assignedIds.some((id) => id.equals(requestedId))) {
                    throw new AppError(
                        "You do not have access to this student's leave applications.",
                        403
                    );
                }
                matchFilter.studentId = requestedId;
            } else {
                matchFilter.studentId = { $in: assignedIds };
            }
        }
    } else if (user.role === "admin") {
        if (query.studentId) {
            matchFilter.studentId = toObjectId(query.studentId, "studentId");
        }
    } else {
        empty = true;
    }

    if (empty) {
        return {
            applications: [],
            pagination: {
                page: query.page,
                limit: query.limit,
                total: 0,
                totalPages: 1,
            },
        };
    }

    if (query.status !== "all") {
        matchFilter.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;

    const [aggregateResult] = await getCollection(COLLECTIONS.LEAVE_APPLICATIONS)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>([
            { $match: matchFilter },
            { $sort: { createdAt: -1, _id: -1 } },
            {
                $facet: {
                    metadata: [{ $count: "total" }],
                    items: [
                        { $skip: skip },
                        { $limit: query.limit },
                        ...buildLeaveLookupStages(),
                    ],
                },
            },
        ])
        .toArray();

    const total = aggregateResult?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        applications: (aggregateResult?.items ?? []).map(mapLeaveDoc),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const reviewLeaveApplication = async (
    user: AuthenticatedUser,
    id: string,
    input: ReviewLeaveApplicationInput
): Promise<LeaveApplicationItem> => {
    const leaveObjectId = toObjectId(id, "leave application ID");
    const reviewerObjectId = toObjectId(user.id, "user ID");
    const leavesCol = getCollection(COLLECTIONS.LEAVE_APPLICATIONS);

    const existing = await leavesCol.findOne({ _id: leaveObjectId });
    if (!existing) {
        throw new AppError("Leave application not found.", 404);
    }

    if (user.role === "teacher") {
        const pairs = await getTeacherAssignedPairs(user.id);
        if (!pairs || pairs.length === 0) {
            throw new AppError(
                "Active teacher profile with class assignments is required.",
                403
            );
        }

        const student = await getCollection(COLLECTIONS.STUDENTS).findOne(
            { _id: existing.studentId },
            { projection: { classId: 1, sectionId: 1 } }
        );
        const isAssigned =
            student &&
            student.classId instanceof ObjectId &&
            student.sectionId instanceof ObjectId &&
            pairs.some(
                (p) =>
                    p.classId.equals(student.classId) &&
                    p.sectionId.equals(student.sectionId)
            );

        if (!isAssigned) {
            throw new AppError(
                "You can only review leave applications for students in your assigned classes.",
                403
            );
        }
    } else if (user.role !== "admin") {
        throw new AppError(
            "You do not have permission to review leave applications.",
            403
        );
    }

    const now = new Date();
    const updateDoc: Document = {
        status: input.status,
        reviewedBy: reviewerObjectId,
        reviewedAt: now,
        updatedAt: now,
    };

    if (input.reviewerRemarks !== undefined) {
        updateDoc.reviewerRemarks = input.reviewerRemarks.trim();
    }

    await leavesCol.updateOne({ _id: leaveObjectId }, { $set: updateDoc });

    return getLeaveByIdInternal(leaveObjectId);
};
