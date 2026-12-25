import {
    MongoServerError,
    ObjectId,
    type Document,
    type Filter,
} from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import type { AuthenticatedUser } from "../../types/auth.types.js";
import AppError from "../../utils/app-error.js";
import { getDhakaDateKey } from "../../utils/date-utils.js";
import type {
    ChildHomeworkStatus,
    EvaluationStatus,
    HomeworkFormOptions,
    HomeworkItem,
    HomeworkSubmissionDetail,
    PaginatedHomeworkResult,
    StudentOwnSubmission,
} from "./homework.types.js";
import type {
    CreateHomeworkInput,
    EvaluateSubmissionInput,
    ListHomeworkQuery,
    ReturnSubmissionInput,
    SubmitHomeworkInput,
    UpdateHomeworkInput,
} from "./homework.validation.js";

const escapeRegex = (value: string): string => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const toObjectId = (id: string, label: string = "ID"): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
    }
    return new ObjectId(id);
};

const toDateFromKey = (dateKey: string): Date => {
    return new Date(`${dateKey}T00:00:00.000Z`);
};

const toDateKey = (value: unknown): string => {
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }
    if (value instanceof Date) {
        return value.toISOString().slice(0, 10);
    }
    return new Date().toISOString().slice(0, 10);
};

const getTodayKey = (): string => getDhakaDateKey();

const toIsoOrNull = (value: unknown): string | null => {
    if (value instanceof Date) {
        return value.toISOString();
    }
    if (typeof value === "string") {
        return value;
    }
    return null;
};

const normalizeEvaluationStatus = (value: unknown): EvaluationStatus => {
    if (value === "evaluated" || value === "returned" || value === "pending") {
        return value;
    }
    return "pending";
};

const computePercentage = (
    marks: number | null,
    maxMarks: number | null
): number | null => {
    if (
        marks === null ||
        maxMarks === null ||
        typeof marks !== "number" ||
        typeof maxMarks !== "number" ||
        maxMarks <= 0
    ) {
        return null;
    }
    return Math.round((marks / maxMarks) * 1000) / 10;
};

const getTeacherProfileForUser = async (
    userId: string
): Promise<{ _id: ObjectId; isActive: boolean } | null> => {
    const userObjectId = toObjectId(userId, "userId");
    const doc = await getCollection(COLLECTIONS.TEACHERS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );
    if (!doc) return null;
    return { _id: doc._id, isActive: doc.isActive !== false };
};

const getTeacherAssignmentsForProfile = async (
    teacherProfileId: ObjectId
): Promise<
    { classId: ObjectId; sectionId: ObjectId; subjectId: ObjectId }[]
> => {
    const docs = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
        .find({ teacherId: teacherProfileId })
        .toArray();

    return docs
        .filter(
            (d) =>
                d.classId instanceof ObjectId &&
                d.sectionId instanceof ObjectId &&
                d.subjectId instanceof ObjectId
        )
        .map((d) => ({
            classId: d.classId as ObjectId,
            sectionId: d.sectionId as ObjectId,
            subjectId: d.subjectId as ObjectId,
        }));
};

const getActiveStudentForUser = async (userId: string) => {
    const userObjectId = toObjectId(userId, "userId");
    return getCollection(COLLECTIONS.STUDENTS).findOne({
        userId: userObjectId,
        isActive: { $ne: false },
    });
};

const getParentLinkedChildren = async (userId: string) => {
    const userObjectId = toObjectId(userId, "userId");
    const parentProfile = await getCollection(COLLECTIONS.PARENTS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );

    if (!parentProfile || parentProfile.isActive === false) {
        return [];
    }

    const links = await getCollection(COLLECTIONS.PARENT_STUDENTS)
        .find({ parentId: parentProfile._id })
        .toArray();

    const studentIds = links
        .map((l) => l.studentId)
        .filter((id): id is ObjectId => id instanceof ObjectId);

    if (studentIds.length === 0) {
        return [];
    }

    return getCollection(COLLECTIONS.STUDENTS)
        .find({ _id: { $in: studentIds }, isActive: { $ne: false } })
        .toArray();
};

const validateReferences = async (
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

    if (!teacherDoc || teacherDoc.isActive === false) {
        throw new AppError(
            "Selected teacher profile was not found or is inactive.",
            400
        );
    }
    if (!classDoc || classDoc.isActive === false) {
        throw new AppError(
            "Selected class was not found or is inactive.",
            400
        );
    }
    if (!sectionDoc || sectionDoc.isActive === false) {
        throw new AppError(
            "Selected section was not found or is inactive.",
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
    if (!subjectDoc || subjectDoc.isActive === false) {
        throw new AppError(
            "Selected subject was not found or is inactive.",
            400
        );
    }
};

const ensureTeacherAssignedToCombo = async (
    teacherObjectId: ObjectId,
    classObjectId: ObjectId,
    sectionObjectId: ObjectId,
    subjectObjectId: ObjectId
): Promise<void> => {
    const assignment = await getCollection(
        COLLECTIONS.TEACHER_ASSIGNMENTS
    ).findOne({
        teacherId: teacherObjectId,
        classId: classObjectId,
        sectionId: sectionObjectId,
        subjectId: subjectObjectId,
    });

    if (!assignment) {
        throw new AppError(
            "You are not assigned to this class, section, and subject combination.",
            403
        );
    }
};

const buildHomeworkLookupStages = (): Document[] => [
    {
        $lookup: {
            from: COLLECTIONS.TEACHERS,
            localField: "teacherId",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, userId: 1, employeeId: 1 } }],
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
    {
        $lookup: {
            from: COLLECTIONS.HOMEWORK_SUBMISSIONS,
            localField: "_id",
            foreignField: "homeworkId",
            pipeline: [{ $project: { _id: 1 } }],
            as: "submissionsList",
        },
    },
    {
        $addFields: {
            submissionCount: { $size: "$submissionsList" },
        },
    },
    {
        $project: {
            submissionsList: 0,
        },
    },
];

const mapHomeworkDoc = (doc: Document): HomeworkItem => {
    const dueDateKey = toDateKey(doc.dueDateKey ?? doc.dueDate);
    const assignedDateKey = toDateKey(
        doc.assignedDateKey ?? doc.assignedDate ?? doc.createdAt ?? doc.dueDate
    );
    const todayKey = getTodayKey();

    return {
        id: doc._id.toString(),
        teacherId: doc.teacherId.toString(),
        teacherName:
            typeof doc.teacherUser?.name === "string"
                ? doc.teacherUser.name
                : null,
        teacherEmployeeId:
            typeof doc.teacherDoc?.employeeId === "string"
                ? doc.teacherDoc.employeeId
                : null,
        classId: doc.classId.toString(),
        className:
            typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
        sectionId: doc.sectionId.toString(),
        sectionName:
            typeof doc.sectionDoc?.name === "string"
                ? doc.sectionDoc.name
                : null,
        subjectId: doc.subjectId.toString(),
        subjectName:
            typeof doc.subjectDoc?.name === "string"
                ? doc.subjectDoc.name
                : null,
        subjectCode:
            typeof doc.subjectDoc?.code === "string"
                ? doc.subjectDoc.code
                : null,
        title: String(doc.title ?? ""),
        description: String(doc.description ?? ""),
        assignedDate:
            toIsoOrNull(doc.assignedDate ?? doc.createdAt ?? doc.dueDate) ??
            new Date().toISOString(),
        assignedDateKey,
        dueDate: toIsoOrNull(doc.dueDate) ?? new Date().toISOString(),
        dueDateKey,
        isOverdue: dueDateKey < todayKey,
        submissionCount:
            typeof doc.submissionCount === "number" ? doc.submissionCount : 0,
        createdAt: toIsoOrNull(doc.createdAt),
        updatedAt: toIsoOrNull(doc.updatedAt),
    };
};

export const getHomeworkById = async (
    user: AuthenticatedUser,
    id: string
): Promise<HomeworkItem> => {
    const homeworkObjectId = toObjectId(id, "homework ID");
    const docs = await getCollection(COLLECTIONS.HOMEWORK)
        .aggregate([
            { $match: { _id: homeworkObjectId } },
            ...buildHomeworkLookupStages(),
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Homework not found.", 404);
    }

    const hw = docs[0];

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to view homework.",
                403
            );
        }

        const isOwner =
            hw.teacherId instanceof ObjectId &&
            hw.teacherId.equals(profile._id);

        if (!isOwner) {
            throw new AppError(
                "You do not have permission to view this homework.",
                403
            );
        }

        await ensureTeacherAssignedToCombo(
            profile._id,
            hw.classId as ObjectId,
            hw.sectionId as ObjectId,
            hw.subjectId as ObjectId
        );
    } else if (user.role === "student") {
        const student = await getActiveStudentForUser(user.id);
        if (!student) {
            throw new AppError(
                "Active student profile is required to view homework.",
                403
            );
        }

        if (
            !(hw.classId instanceof ObjectId) ||
            !(hw.sectionId instanceof ObjectId) ||
            !(student.classId instanceof ObjectId) ||
            !(student.sectionId instanceof ObjectId) ||
            !hw.classId.equals(student.classId) ||
            !hw.sectionId.equals(student.sectionId)
        ) {
            throw new AppError(
                "You can only view homework assigned to your class and section.",
                403
            );
        }
    } else if (user.role === "parent") {
        const children = await getParentLinkedChildren(user.id);
        const isLinkedChildHomework = children.some(
            (child) =>
                hw.classId instanceof ObjectId &&
                hw.sectionId instanceof ObjectId &&
                child.classId instanceof ObjectId &&
                child.sectionId instanceof ObjectId &&
                hw.classId.equals(child.classId) &&
                hw.sectionId.equals(child.sectionId)
        );

        if (!isLinkedChildHomework) {
            throw new AppError(
                "You do not have access to this homework.",
                403
            );
        }
    } else if (user.role !== "admin") {
        throw new AppError("You do not have access to this homework.", 403);
    }

    return mapHomeworkDoc(hw);
};

export const createHomework = async (
    user: AuthenticatedUser,
    input: CreateHomeworkInput
): Promise<HomeworkItem> => {
    const classObjectId = toObjectId(input.classId, "classId");
    const sectionObjectId = toObjectId(input.sectionId, "sectionId");
    const subjectObjectId = toObjectId(input.subjectId, "subjectId");
    const createdByObjectId = toObjectId(user.id, "createdBy");

    let teacherObjectId: ObjectId;

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to create homework.",
                403
            );
        }
        teacherObjectId = profile._id;
    } else {
        if (!input.teacherId) {
            throw new AppError(
                "Please select a teacher for this homework.",
                400
            );
        }
        teacherObjectId = toObjectId(input.teacherId, "teacherId");
    }

    await validateReferences(
        teacherObjectId,
        classObjectId,
        sectionObjectId,
        subjectObjectId
    );

    if (user.role === "teacher") {
        await ensureTeacherAssignedToCombo(
            teacherObjectId,
            classObjectId,
            sectionObjectId,
            subjectObjectId
        );
    }

    const now = new Date();
    const result = await getCollection(COLLECTIONS.HOMEWORK).insertOne({
        teacherId: teacherObjectId,
        createdBy: createdByObjectId,
        classId: classObjectId,
        sectionId: sectionObjectId,
        subjectId: subjectObjectId,
        title: input.title,
        description: input.description,
        assignedDate: toDateFromKey(input.assignedDate),
        assignedDateKey: input.assignedDate,
        dueDate: toDateFromKey(input.dueDate),
        dueDateKey: input.dueDate,
        createdAt: now,
        updatedAt: now,
    });

    return getHomeworkById(user, result.insertedId.toString());
};

export const updateHomework = async (
    user: AuthenticatedUser,
    id: string,
    input: UpdateHomeworkInput
): Promise<HomeworkItem> => {
    const homeworkObjectId = toObjectId(id, "homework ID");
    const homeworkCol = getCollection(COLLECTIONS.HOMEWORK);

    const existing = await homeworkCol.findOne({ _id: homeworkObjectId });
    if (!existing) {
        throw new AppError("Homework not found.", 404);
    }

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to update homework.",
                403
            );
        }
        if (
            !(existing.teacherId instanceof ObjectId) ||
            !existing.teacherId.equals(profile._id)
        ) {
            throw new AppError("You can only update your own homework.", 403);
        }
    }

    const nextClassId = input.classId
        ? toObjectId(input.classId, "classId")
        : (existing.classId as ObjectId);
    const nextSectionId = input.sectionId
        ? toObjectId(input.sectionId, "sectionId")
        : (existing.sectionId as ObjectId);
    const nextSubjectId = input.subjectId
        ? toObjectId(input.subjectId, "subjectId")
        : (existing.subjectId as ObjectId);

    const nextAssignedKey =
        input.assignedDate ??
        toDateKey(existing.assignedDateKey ?? existing.assignedDate ?? existing.createdAt);
    const nextDueKey =
        input.dueDate ?? toDateKey(existing.dueDateKey ?? existing.dueDate);

    if (nextDueKey < nextAssignedKey) {
        throw new AppError(
            "Due date cannot be earlier than assigned date.",
            400
        );
    }

    await validateReferences(
        existing.teacherId as ObjectId,
        nextClassId,
        nextSectionId,
        nextSubjectId
    );

    if (user.role === "teacher") {
        await ensureTeacherAssignedToCombo(
            existing.teacherId as ObjectId,
            nextClassId,
            nextSectionId,
            nextSubjectId
        );
    }

    const updateFields: Document = {
        updatedAt: new Date(),
    };

    if (input.classId !== undefined) updateFields.classId = nextClassId;
    if (input.sectionId !== undefined) updateFields.sectionId = nextSectionId;
    if (input.subjectId !== undefined) updateFields.subjectId = nextSubjectId;
    if (input.title !== undefined) updateFields.title = input.title;
    if (input.description !== undefined) updateFields.description = input.description;
    if (input.assignedDate !== undefined) {
        updateFields.assignedDate = toDateFromKey(input.assignedDate);
        updateFields.assignedDateKey = input.assignedDate;
    }
    if (input.dueDate !== undefined) {
        updateFields.dueDate = toDateFromKey(input.dueDate);
        updateFields.dueDateKey = input.dueDate;
    }

    await homeworkCol.updateOne(
        { _id: homeworkObjectId },
        { $set: updateFields }
    );

    return getHomeworkById(user, id);
};

export const deleteHomework = async (
    user: AuthenticatedUser,
    id: string
): Promise<void> => {
    const homeworkObjectId = toObjectId(id, "homework ID");
    const homeworkCol = getCollection(COLLECTIONS.HOMEWORK);

    const existing = await homeworkCol.findOne({ _id: homeworkObjectId });
    if (!existing) {
        throw new AppError("Homework not found.", 404);
    }

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to delete homework.",
                403
            );
        }
        if (
            !(existing.teacherId instanceof ObjectId) ||
            !existing.teacherId.equals(profile._id)
        ) {
            throw new AppError("You can only delete your own homework.", 403);
        }
        await ensureTeacherAssignedToCombo(
            profile._id,
            existing.classId as ObjectId,
            existing.sectionId as ObjectId,
            existing.subjectId as ObjectId
        );
    }

    await Promise.all([
        homeworkCol.deleteOne({ _id: homeworkObjectId }),
        getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS).deleteMany({
            homeworkId: homeworkObjectId,
        }),
    ]);
};

export const listHomework = async (
    user: AuthenticatedUser,
    query: ListHomeworkQuery
): Promise<PaginatedHomeworkResult> => {
    const matchFilter: Filter<Document> = {};
    let empty = false;
    let studentProfile: Document | null = null;
    let parentChildren: Document[] = [];

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            empty = true;
        } else {
            const assignments = await getTeacherAssignmentsForProfile(
                profile._id
            );
            if (assignments.length === 0) {
                empty = true;
            } else {
                matchFilter.teacherId = profile._id;
                matchFilter.$or = assignments;
            }
        }
    } else if (user.role === "student") {
        studentProfile = await getActiveStudentForUser(user.id);
        if (
            !studentProfile ||
            !studentProfile.classId ||
            !studentProfile.sectionId
        ) {
            empty = true;
        } else {
            matchFilter.classId = studentProfile.classId;
            matchFilter.sectionId = studentProfile.sectionId;
        }
    } else if (user.role === "parent") {
        const children = await getParentLinkedChildren(user.id);
        if (children.length === 0) {
            empty = true;
        } else {
            parentChildren = children;
            if (query.studentId) {
                const stuObj = toObjectId(query.studentId, "studentId");
                const matched = children.find((c) => c._id.equals(stuObj));
                if (!matched) {
                    throw new AppError(
                        "You do not have access to this student's homework.",
                        403
                    );
                }
                parentChildren = [matched];
            }

            const pairs = parentChildren
                .filter((c) => c.classId && c.sectionId)
                .map((c) => ({ classId: c.classId, sectionId: c.sectionId }));

            if (pairs.length === 0) {
                empty = true;
            } else {
                matchFilter.$or = pairs;
            }
        }
    }

    if (empty) {
        return {
            homework: [],
            pagination: {
                page: query.page,
                limit: query.limit,
                total: 0,
                totalPages: 1,
            },
        };
    }

    if (query.classId && (user.role === "admin" || user.role === "teacher")) {
        matchFilter.classId = toObjectId(query.classId, "classId");
    }
    if (query.sectionId && (user.role === "admin" || user.role === "teacher")) {
        matchFilter.sectionId = toObjectId(query.sectionId, "sectionId");
    }
    if (query.subjectId) {
        matchFilter.subjectId = toObjectId(query.subjectId, "subjectId");
    }
    if (query.teacherId && user.role === "admin") {
        matchFilter.teacherId = toObjectId(query.teacherId, "teacherId");
    }

    const todayDate = toDateFromKey(getTodayKey());
    if (query.status === "upcoming") {
        matchFilter.dueDate = { $gte: todayDate };
    } else if (query.status === "overdue") {
        matchFilter.dueDate = { $lt: todayDate };
    } else if (query.startDate || query.endDate) {
        const range: Record<string, Date> = {};
        if (query.startDate) range.$gte = toDateFromKey(query.startDate);
        if (query.endDate) {
            const end = toDateFromKey(query.endDate);
            end.setUTCDate(end.getUTCDate() + 1);
            range.$lt = end;
        }
        matchFilter.dueDate = range;
    }

    // For student submitted/pending filter
    if (
        studentProfile &&
        (query.status === "submitted" || query.status === "pending")
    ) {
        const ownSubmissions = await getCollection(
            COLLECTIONS.HOMEWORK_SUBMISSIONS
        )
            .find(
                { studentId: studentProfile._id },
                { projection: { homeworkId: 1 } }
            )
            .toArray();
        const submittedHwIds = ownSubmissions
            .map((s) => s.homeworkId)
            .filter((id): id is ObjectId => id instanceof ObjectId);

        if (query.status === "submitted") {
            matchFilter._id = { $in: submittedHwIds };
        } else {
            matchFilter._id = { $nin: submittedHwIds };
        }
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildHomeworkLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [{ title: regex }, { description: regex }],
            },
        });
    }

    const sortDir = query.sortOrder === "asc" ? 1 : -1;
    const sortFieldMap: Record<ListHomeworkQuery["sortBy"], string> = {
        dueDate: "dueDate",
        assignedDate: "assignedDate",
        title: "title",
        createdAt: "createdAt",
    };
    const skip = (query.page - 1) * query.limit;

    pipeline.push({
        $sort: {
            [sortFieldMap[query.sortBy]]: sortDir,
            _id: sortDir,
        },
    });

    pipeline.push({
        $facet: {
            metadata: [{ $count: "total" }],
            items: [{ $skip: skip }, { $limit: query.limit }],
        },
    });

    const [result] = await getCollection(COLLECTIONS.HOMEWORK)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    const items = (result?.items ?? []).map(mapHomeworkDoc);
    const hwObjectIds = items.map((h) => new ObjectId(h.id));

    // Attach student's own submission
    if (studentProfile && hwObjectIds.length > 0) {
        const subs = await getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS)
            .find({
                homeworkId: { $in: hwObjectIds },
                studentId: studentProfile._id,
            })
            .toArray();

        const subMap = new Map<string, StudentOwnSubmission>();
        for (const s of subs) {
            const marks = typeof s.marks === "number" ? s.marks : null;
            const maxMarks = typeof s.maxMarks === "number" ? s.maxMarks : null;
            subMap.set(s.homeworkId.toString(), {
                id: s._id.toString(),
                content: String(s.content ?? ""),
                submittedAt: toIsoOrNull(s.submittedAt),
                updatedAt: toIsoOrNull(s.updatedAt),
                marks,
                maxMarks,
                percentage: computePercentage(marks, maxMarks),
                feedback: typeof s.feedback === "string" ? s.feedback : null,
                evaluationStatus: normalizeEvaluationStatus(s.evaluationStatus),
                evaluatedAt: toIsoOrNull(s.evaluatedAt),
            });
        }

        for (const item of items) {
            item.mySubmission = subMap.get(item.id) ?? null;
        }
    }

    // Attach parent's linked children submission status
    if (parentChildren.length > 0 && hwObjectIds.length > 0) {
        const childIds = parentChildren.map((c) => c._id);
        const childUserIds = parentChildren
            .map((c) => c.userId)
            .filter((id): id is ObjectId => id instanceof ObjectId);

        const [childUsers, childSubs] = await Promise.all([
            childUserIds.length > 0
                ? getCollection(COLLECTIONS.USERS)
                      .find(
                          { _id: { $in: childUserIds } },
                          { projection: { _id: 1, name: 1 } }
                      )
                      .toArray()
                : Promise.resolve([]),
            getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS)
                .find({
                    homeworkId: { $in: hwObjectIds },
                    studentId: { $in: childIds },
                })
                .toArray(),
        ]);

        const userNameMap = new Map(
            childUsers.map((u) => [u._id.toString(), String(u.name ?? "Student")])
        );
        const subKeyMap = new Map<string, Document>();
        for (const s of childSubs) {
            subKeyMap.set(`${s.homeworkId.toString()}:${s.studentId.toString()}`, s);
        }

        for (const item of items) {
            const matchingChildren = parentChildren.filter(
                (c) =>
                    c.classId?.toString() === item.classId &&
                    c.sectionId?.toString() === item.sectionId
            );

            item.childSubmissions = matchingChildren.map((child): ChildHomeworkStatus => {
                const sub = subKeyMap.get(`${item.id}:${child._id.toString()}`);
                const marks =
                    sub && typeof sub.marks === "number" ? sub.marks : null;
                const maxMarks =
                    sub && typeof sub.maxMarks === "number"
                        ? sub.maxMarks
                        : null;
                return {
                    studentId: child._id.toString(),
                    studentName: child.userId
                        ? userNameMap.get(child.userId.toString()) ?? "Student"
                        : "Student",
                    studentCode: String(child.studentId ?? ""),
                    isSubmitted: Boolean(sub),
                    submittedAt: sub ? toIsoOrNull(sub.submittedAt) : null,
                    evaluationStatus: sub
                        ? normalizeEvaluationStatus(sub.evaluationStatus)
                        : null,
                    marks,
                    maxMarks,
                    percentage: computePercentage(marks, maxMarks),
                    feedback:
                        sub && typeof sub.feedback === "string"
                            ? sub.feedback
                            : null,
                    evaluatedAt: sub ? toIsoOrNull(sub.evaluatedAt) : null,
                };
            });
        }
    }

    return {
        homework: items,
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const submitHomework = async (
    user: AuthenticatedUser,
    homeworkId: string,
    input: SubmitHomeworkInput
): Promise<StudentOwnSubmission> => {
    const homeworkObjectId = toObjectId(homeworkId, "homework ID");
    const student = await getActiveStudentForUser(user.id);

    if (!student) {
        throw new AppError(
            "Active student profile is required to submit homework.",
            403
        );
    }

    const hw = await getCollection(COLLECTIONS.HOMEWORK).findOne({
        _id: homeworkObjectId,
    });
    if (!hw) {
        throw new AppError("Homework not found.", 404);
    }

    if (
        !(hw.classId instanceof ObjectId) ||
        !(hw.sectionId instanceof ObjectId) ||
        !hw.classId.equals(student.classId) ||
        !hw.sectionId.equals(student.sectionId)
    ) {
        throw new AppError(
            "You can only submit homework assigned to your class and section.",
            403
        );
    }

    const submissionsCol = getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS);
    const existing = await submissionsCol.findOne(
        { homeworkId: homeworkObjectId, studentId: student._id },
        { projection: { _id: 1 } }
    );

    if (existing) {
        throw new AppError(
            "You have already submitted this homework.",
            409
        );
    }

    const now = new Date();
    try {
        const result = await submissionsCol.insertOne({
            homeworkId: homeworkObjectId,
            studentId: student._id,
            content: input.content,
            evaluationStatus: "pending",
            submittedAt: now,
            createdAt: now,
            updatedAt: now,
        });

        return {
            id: result.insertedId.toString(),
            content: input.content,
            submittedAt: now.toISOString(),
            updatedAt: now.toISOString(),
            marks: null,
            maxMarks: null,
            percentage: null,
            feedback: null,
            evaluationStatus: "pending",
            evaluatedAt: null,
        };
    } catch (error) {
        if (error instanceof MongoServerError && error.code === 11000) {
            throw new AppError(
                "You have already submitted this homework.",
                409
            );
        }
        throw error;
    }
};

export const updateSubmission = async (
    user: AuthenticatedUser,
    homeworkId: string,
    input: SubmitHomeworkInput
): Promise<StudentOwnSubmission> => {
    const homeworkObjectId = toObjectId(homeworkId, "homework ID");
    const student = await getActiveStudentForUser(user.id);

    if (!student) {
        throw new AppError(
            "Active student profile is required to update submission.",
            403
        );
    }

    const hw = await getCollection(COLLECTIONS.HOMEWORK).findOne({
        _id: homeworkObjectId,
    });
    if (!hw) {
        throw new AppError("Homework not found.", 404);
    }

    const dueKey = toDateKey(hw.dueDateKey ?? hw.dueDate);
    if (dueKey < getTodayKey()) {
        throw new AppError(
            "Cannot update submission after the due date has passed.",
            400
        );
    }

    const submissionsCol = getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS);
    const existing = await submissionsCol.findOne({
        homeworkId: homeworkObjectId,
        studentId: student._id,
    });

    if (!existing) {
        throw new AppError("No existing submission found to update.", 404);
    }

    if (existing.evaluationStatus === "evaluated") {
        throw new AppError(
            "Cannot update an already evaluated submission.",
            400
        );
    }

    const now = new Date();
    await submissionsCol.updateOne(
        { _id: existing._id },
        {
            $set: {
                content: input.content,
                evaluationStatus: "pending",
                updatedAt: now,
            },
        }
    );

    const marks = typeof existing.marks === "number" ? existing.marks : null;
    const maxMarks =
        typeof existing.maxMarks === "number" ? existing.maxMarks : null;

    return {
        id: existing._id.toString(),
        content: input.content,
        submittedAt: toIsoOrNull(existing.submittedAt),
        updatedAt: now.toISOString(),
        marks,
        maxMarks,
        percentage: computePercentage(marks, maxMarks),
        feedback: typeof existing.feedback === "string" ? existing.feedback : null,
        evaluationStatus: "pending",
        evaluatedAt: toIsoOrNull(existing.evaluatedAt),
    };
};

export const getHomeworkSubmissions = async (
    user: AuthenticatedUser,
    homeworkId: string
): Promise<HomeworkSubmissionDetail[]> => {
    const homeworkObjectId = toObjectId(homeworkId, "homework ID");
    const hw = await getCollection(COLLECTIONS.HOMEWORK).findOne({
        _id: homeworkObjectId,
    });

    if (!hw) {
        throw new AppError("Homework not found.", 404);
    }

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to view submissions.",
                403
            );
        }

        const isOwner =
            hw.teacherId instanceof ObjectId &&
            hw.teacherId.equals(profile._id);

        if (!isOwner) {
            throw new AppError(
                "You do not have permission to view submissions for this homework.",
                403
            );
        }

        await ensureTeacherAssignedToCombo(
            profile._id,
            hw.classId as ObjectId,
            hw.sectionId as ObjectId,
            hw.subjectId as ObjectId
        );
    }

    const docs = await getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS)
        .aggregate([
            { $match: { homeworkId: homeworkObjectId } },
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
                    preserveNullAndEmptyArrays: true,
                },
            },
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
                    from: COLLECTIONS.USERS,
                    localField: "evaluatedBy",
                    foreignField: "_id",
                    pipeline: [{ $project: { _id: 1, name: 1 } }],
                    as: "evaluatorUser",
                },
            },
            {
                $unwind: {
                    path: "$evaluatorUser",
                    preserveNullAndEmptyArrays: true,
                },
            },
            { $sort: { "studentDoc.rollNumber": 1, submittedAt: -1 } },
        ])
        .toArray();

    return docs.map((doc) => mapSubmissionDetailDoc(doc));
};

const mapSubmissionDetailDoc = (doc: Document): HomeworkSubmissionDetail => {
    const marks = typeof doc.marks === "number" ? doc.marks : null;
    const maxMarks = typeof doc.maxMarks === "number" ? doc.maxMarks : null;
    return {
        id: doc._id.toString(),
        homeworkId: doc.homeworkId.toString(),
        studentId: doc.studentId.toString(),
        studentCode: String(doc.studentDoc?.studentId ?? ""),
        studentName: String(doc.studentUser?.name ?? "Unknown Student"),
        rollNumber:
            typeof doc.studentDoc?.rollNumber === "number"
                ? doc.studentDoc.rollNumber
                : 0,
        content: String(doc.content ?? ""),
        submittedAt: toIsoOrNull(doc.submittedAt),
        createdAt: toIsoOrNull(doc.createdAt ?? doc.submittedAt),
        updatedAt: toIsoOrNull(doc.updatedAt),
        marks,
        maxMarks,
        percentage: computePercentage(marks, maxMarks),
        feedback: typeof doc.feedback === "string" ? doc.feedback : null,
        evaluationStatus: normalizeEvaluationStatus(doc.evaluationStatus),
        evaluatedBy:
            doc.evaluatedBy instanceof ObjectId
                ? doc.evaluatedBy.toString()
                : null,
        evaluatedByName:
            typeof doc.evaluatorUser?.name === "string"
                ? doc.evaluatorUser.name
                : null,
        evaluatedAt: toIsoOrNull(doc.evaluatedAt),
    };
};

const verifySubmissionEvaluationAccess = async (
    user: AuthenticatedUser,
    submissionId: string
): Promise<{ submission: Document; homework: Document }> => {
    const submissionObjectId = toObjectId(submissionId, "submission ID");
    const submission = await getCollection(
        COLLECTIONS.HOMEWORK_SUBMISSIONS
    ).findOne({ _id: submissionObjectId });

    if (!submission) {
        throw new AppError("Homework submission not found.", 404);
    }

    if (!(submission.homeworkId instanceof ObjectId)) {
        throw new AppError("Invalid homework reference on submission.", 400);
    }

    const hw = await getCollection(COLLECTIONS.HOMEWORK).findOne({
        _id: submission.homeworkId,
    });
    if (!hw) {
        throw new AppError("Associated homework not found.", 404);
    }

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to evaluate submissions.",
                403
            );
        }

        const isOwner =
            hw.teacherId instanceof ObjectId &&
            hw.teacherId.equals(profile._id);

        if (!isOwner) {
            throw new AppError(
                "You do not have permission to evaluate submissions for this homework.",
                403
            );
        }

        await ensureTeacherAssignedToCombo(
            profile._id,
            hw.classId as ObjectId,
            hw.sectionId as ObjectId,
            hw.subjectId as ObjectId
        );
    }

    return { submission, homework: hw };
};

const getSubmissionDetailById = async (
    submissionObjectId: ObjectId
): Promise<HomeworkSubmissionDetail> => {
    const docs = await getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS)
        .aggregate([
            { $match: { _id: submissionObjectId } },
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
                    preserveNullAndEmptyArrays: true,
                },
            },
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
                    from: COLLECTIONS.USERS,
                    localField: "evaluatedBy",
                    foreignField: "_id",
                    pipeline: [{ $project: { _id: 1, name: 1 } }],
                    as: "evaluatorUser",
                },
            },
            {
                $unwind: {
                    path: "$evaluatorUser",
                    preserveNullAndEmptyArrays: true,
                },
            },
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Homework submission not found.", 404);
    }

    return mapSubmissionDetailDoc(docs[0]);
};

export const evaluateSubmission = async (
    user: AuthenticatedUser,
    submissionId: string,
    input: EvaluateSubmissionInput
): Promise<HomeworkSubmissionDetail> => {
    const { submission } = await verifySubmissionEvaluationAccess(
        user,
        submissionId
    );
    const evaluatorObjectId = toObjectId(user.id, "evaluatedBy");
    const now = new Date();
    const feedbackText = input.feedback?.trim() ?? "";

    await getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS).updateOne(
        { _id: submission._id },
        {
            $set: {
                marks: input.marks,
                maxMarks: input.maxMarks,
                feedback: feedbackText,
                evaluationStatus: "evaluated",
                evaluatedBy: evaluatorObjectId,
                evaluatedAt: now,
                updatedAt: now,
            },
            $push: {
                evaluationHistory: {
                    action: "evaluated",
                    marks: input.marks,
                    maxMarks: input.maxMarks,
                    feedback: feedbackText,
                    evaluatedBy: evaluatorObjectId,
                    evaluatedAt: now,
                },
            } as Document,
        }
    );

    return getSubmissionDetailById(submission._id as ObjectId);
};

export const returnSubmission = async (
    user: AuthenticatedUser,
    submissionId: string,
    input: ReturnSubmissionInput
): Promise<HomeworkSubmissionDetail> => {
    const { submission } = await verifySubmissionEvaluationAccess(
        user,
        submissionId
    );
    const evaluatorObjectId = toObjectId(user.id, "evaluatedBy");
    const now = new Date();
    const feedbackText = input.feedback.trim();

    await getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS).updateOne(
        { _id: submission._id },
        {
            $set: {
                feedback: feedbackText,
                evaluationStatus: "returned",
                evaluatedBy: evaluatorObjectId,
                evaluatedAt: now,
                updatedAt: now,
            },
            $unset: {
                marks: "",
                maxMarks: "",
            },
            $push: {
                evaluationHistory: {
                    action: "returned",
                    feedback: feedbackText,
                    evaluatedBy: evaluatorObjectId,
                    evaluatedAt: now,
                },
            } as Document,
        }
    );

    return getSubmissionDetailById(submission._id as ObjectId);
};

export const getHomeworkFormOptions = async (
    user: AuthenticatedUser
): Promise<HomeworkFormOptions> => {
    if (user.role === "parent") {
        const children = await getParentLinkedChildren(user.id);
        const childUserIds = children
            .map((c) => c.userId)
            .filter((id): id is ObjectId => id instanceof ObjectId);
        const classIds = children
            .map((c) => c.classId)
            .filter((id): id is ObjectId => id instanceof ObjectId);
        const sectionIds = children
            .map((c) => c.sectionId)
            .filter((id): id is ObjectId => id instanceof ObjectId);

        const [users, classes, sections] = await Promise.all([
            childUserIds.length > 0
                ? getCollection(COLLECTIONS.USERS)
                      .find({ _id: { $in: childUserIds } })
                      .toArray()
                : Promise.resolve([]),
            classIds.length > 0
                ? getCollection(COLLECTIONS.CLASSES)
                      .find({ _id: { $in: classIds } })
                      .toArray()
                : Promise.resolve([]),
            sectionIds.length > 0
                ? getCollection(COLLECTIONS.SECTIONS)
                      .find({ _id: { $in: sectionIds } })
                      .toArray()
                : Promise.resolve([]),
        ]);

        const userMap = new Map(users.map((u) => [u._id.toString(), String(u.name ?? "")]));
        const classMap = new Map(classes.map((c) => [c._id.toString(), String(c.name ?? "")]));
        const sectionMap = new Map(sections.map((s) => [s._id.toString(), String(s.name ?? "")]));

        return {
            classes: [],
            sections: [],
            subjects: [],
            teachers: [],
            assignments: [],
            children: children.map((c) => ({
                studentId: c._id.toString(),
                studentCode: String(c.studentId ?? ""),
                name: c.userId ? userMap.get(c.userId.toString()) ?? "Student" : "Student",
                classId: c.classId?.toString() ?? "",
                sectionId: c.sectionId?.toString() ?? "",
                className: c.classId ? classMap.get(c.classId.toString()) ?? null : null,
                sectionName: c.sectionId ? sectionMap.get(c.sectionId.toString()) ?? null : null,
            })),
        };
    }

    if (user.role === "student") {
        return {
            classes: [],
            sections: [],
            subjects: [],
            teachers: [],
            assignments: [],
            children: [],
        };
    }

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            return {
                classes: [],
                sections: [],
                subjects: [],
                teachers: [],
                assignments: [],
                children: [],
            };
        }

        const assignments = await getTeacherAssignmentsForProfile(profile._id);
        if (assignments.length === 0) {
            return {
                classes: [],
                sections: [],
                subjects: [],
                teachers: [],
                assignments: [],
                children: [],
            };
        }

        const [classes, sections, subjects] = await Promise.all([
            getCollection(COLLECTIONS.CLASSES)
                .find({
                    _id: { $in: assignments.map((a) => a.classId) },
                    isActive: { $ne: false },
                })
                .sort({ name: 1 })
                .toArray(),
            getCollection(COLLECTIONS.SECTIONS)
                .find({
                    _id: { $in: assignments.map((a) => a.sectionId) },
                    isActive: { $ne: false },
                })
                .sort({ name: 1 })
                .toArray(),
            getCollection(COLLECTIONS.SUBJECTS)
                .find({
                    _id: { $in: assignments.map((a) => a.subjectId) },
                    isActive: { $ne: false },
                })
                .sort({ name: 1 })
                .toArray(),
        ]);

        return {
            classes: classes.map((c) => ({
                id: c._id.toString(),
                name: String(c.name ?? ""),
                academicYear: String(c.academicYear ?? ""),
            })),
            sections: sections.map((s) => ({
                id: s._id.toString(),
                classId: s.classId?.toString() ?? "",
                name: String(s.name ?? ""),
            })),
            subjects: subjects.map((sub) => ({
                id: sub._id.toString(),
                name: String(sub.name ?? ""),
                code: String(sub.code ?? ""),
            })),
            teachers: [],
            assignments: assignments.map((a) => ({
                teacherId: profile._id.toString(),
                classId: a.classId.toString(),
                sectionId: a.sectionId.toString(),
                subjectId: a.subjectId.toString(),
            })),
            children: [],
        };
    }

    // Admin
    const [classes, sections, subjects, teachers] = await Promise.all([
        getCollection(COLLECTIONS.CLASSES)
            .find({ isActive: { $ne: false } })
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.SECTIONS)
            .find({ isActive: { $ne: false } })
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.SUBJECTS)
            .find({ isActive: { $ne: false } })
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.TEACHERS)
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
                { $sort: { "user.name": 1 } },
            ])
            .toArray(),
    ]);

    return {
        classes: classes.map((c) => ({
            id: c._id.toString(),
            name: String(c.name ?? ""),
            academicYear: String(c.academicYear ?? ""),
        })),
        sections: sections.map((s) => ({
            id: s._id.toString(),
            classId: s.classId?.toString() ?? "",
            name: String(s.name ?? ""),
        })),
        subjects: subjects.map((sub) => ({
            id: sub._id.toString(),
            name: String(sub.name ?? ""),
            code: String(sub.code ?? ""),
        })),
        teachers: teachers.map((t) => ({
            id: t._id.toString(),
            name: String(t.user?.name ?? "Teacher"),
            employeeId: String(t.employeeId ?? ""),
        })),
        assignments: [],
        children: [],
    };
};
