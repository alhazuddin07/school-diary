import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import type { AuthenticatedUser } from "../../types/auth.types.js";
import AppError from "../../utils/app-error.js";
import type {
    DailyDiaryFormOptions,
    DailyDiaryItem,
    PaginatedDailyDiariesResult,
} from "./daily-diaries.types.js";
import type {
    CreateDailyDiaryInput,
    ListDailyDiariesQuery,
    UpdateDailyDiaryInput,
} from "./daily-diaries.validation.js";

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

const toIsoOrNull = (value: unknown): string | null => {
    if (value instanceof Date) {
        return value.toISOString();
    }
    if (typeof value === "string") {
        return value;
    }
    return null;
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

const getActiveStudentForUser = async (userId: string) => {
    const userObjectId = toObjectId(userId, "userId");
    return getCollection(COLLECTIONS.STUDENTS).findOne({
        userId: userObjectId,
        isActive: { $ne: false },
    });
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

const buildDiaryLookupStages = (): Document[] => [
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
];

const mapDiaryDoc = (doc: Document): DailyDiaryItem => ({
    id: doc._id.toString(),
    teacherId: doc.teacherId.toString(),
    teacherName:
        typeof doc.teacherUser?.name === "string" ? doc.teacherUser.name : null,
    teacherEmployeeId:
        typeof doc.teacherDoc?.employeeId === "string"
            ? doc.teacherDoc.employeeId
            : null,
    createdBy: doc.createdBy ? doc.createdBy.toString() : null,
    classId: doc.classId.toString(),
    className: typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
    sectionId: doc.sectionId.toString(),
    sectionName:
        typeof doc.sectionDoc?.name === "string" ? doc.sectionDoc.name : null,
    subjectId: doc.subjectId.toString(),
    subjectName:
        typeof doc.subjectDoc?.name === "string" ? doc.subjectDoc.name : null,
    subjectCode:
        typeof doc.subjectDoc?.code === "string" ? doc.subjectDoc.code : null,
    date: toIsoOrNull(doc.date) ?? new Date().toISOString(),
    dateKey: toDateKey(doc.dateKey ?? doc.date),
    title: String(doc.title ?? ""),
    content: String(doc.content ?? ""),
    classwork: typeof doc.classwork === "string" ? doc.classwork : null,
    homeworkInstructions:
        typeof doc.homeworkInstructions === "string"
            ? doc.homeworkInstructions
            : null,
    notes: typeof doc.notes === "string" ? doc.notes : null,
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

export const getDiaryById = async (id: string): Promise<DailyDiaryItem> => {
    const diaryObjectId = toObjectId(id, "diary ID");
    const docs = await getCollection(COLLECTIONS.DAILY_DIARIES)
        .aggregate([
            { $match: { _id: diaryObjectId } },
            ...buildDiaryLookupStages(),
        ])
        .toArray();

    if (docs.length === 0) {
        throw new AppError("Diary entry not found.", 404);
    }

    return mapDiaryDoc(docs[0]);
};

export const createDailyDiary = async (
    user: AuthenticatedUser,
    input: CreateDailyDiaryInput
): Promise<DailyDiaryItem> => {
    const classObjectId = toObjectId(input.classId, "classId");
    const sectionObjectId = toObjectId(input.sectionId, "sectionId");
    const subjectObjectId = toObjectId(input.subjectId, "subjectId");
    const createdByObjectId = toObjectId(user.id, "createdBy");

    let teacherObjectId: ObjectId;

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to create diary entries.",
                403
            );
        }
        teacherObjectId = profile._id;
    } else {
        // Admin must specify a valid active teacherId
        if (!input.teacherId) {
            throw new AppError(
                "Please select a teacher for this diary entry.",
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
    const docToInsert: Document = {
        teacherId: teacherObjectId,
        createdBy: createdByObjectId,
        classId: classObjectId,
        sectionId: sectionObjectId,
        subjectId: subjectObjectId,
        date: toDateFromKey(input.date),
        dateKey: input.date,
        title: input.title,
        content: input.content,
        classwork: input.classwork,
        createdAt: now,
        updatedAt: now,
    };

    if (input.homeworkInstructions !== undefined) {
        docToInsert.homeworkInstructions = input.homeworkInstructions;
    }
    if (input.notes !== undefined) {
        docToInsert.notes = input.notes;
    }

    const result = await getCollection(COLLECTIONS.DAILY_DIARIES).insertOne(
        docToInsert
    );

    return getDiaryById(result.insertedId.toString());
};

export const updateDailyDiary = async (
    user: AuthenticatedUser,
    id: string,
    input: UpdateDailyDiaryInput
): Promise<DailyDiaryItem> => {
    const diaryObjectId = toObjectId(id, "diary ID");
    const diariesCol = getCollection(COLLECTIONS.DAILY_DIARIES);

    const existing = await diariesCol.findOne({ _id: diaryObjectId });
    if (!existing) {
        throw new AppError("Diary entry not found.", 404);
    }

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to update diary entries.",
                403
            );
        }
        if (
            !(existing.teacherId instanceof ObjectId) ||
            !existing.teacherId.equals(profile._id)
        ) {
            throw new AppError(
                "You can only update your own diary entries.",
                403
            );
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
    if (input.date !== undefined) {
        updateFields.date = toDateFromKey(input.date);
        updateFields.dateKey = input.date;
    }
    if (input.title !== undefined) updateFields.title = input.title;
    if (input.content !== undefined) updateFields.content = input.content;
    if (input.classwork !== undefined) updateFields.classwork = input.classwork;
    if (input.homeworkInstructions !== undefined) {
        updateFields.homeworkInstructions = input.homeworkInstructions;
    }
    if (input.notes !== undefined) updateFields.notes = input.notes;

    await diariesCol.updateOne({ _id: diaryObjectId }, { $set: updateFields });

    return getDiaryById(id);
};

export const deleteDailyDiary = async (
    user: AuthenticatedUser,
    id: string
): Promise<void> => {
    const diaryObjectId = toObjectId(id, "diary ID");
    const diariesCol = getCollection(COLLECTIONS.DAILY_DIARIES);

    const existing = await diariesCol.findOne({ _id: diaryObjectId });
    if (!existing) {
        throw new AppError("Diary entry not found.", 404);
    }

    if (user.role === "teacher") {
        const profile = await getTeacherProfileForUser(user.id);
        if (!profile || !profile.isActive) {
            throw new AppError(
                "Active teacher profile is required to delete diary entries.",
                403
            );
        }
        if (
            !(existing.teacherId instanceof ObjectId) ||
            !existing.teacherId.equals(profile._id)
        ) {
            throw new AppError(
                "You can only delete your own diary entries.",
                403
            );
        }
    }

    await diariesCol.deleteOne({ _id: diaryObjectId });
};

export const listDailyDiaries = async (
    user: AuthenticatedUser,
    query: ListDailyDiariesQuery
): Promise<PaginatedDailyDiariesResult> => {
    const matchFilter: Filter<Document> = {};
    let empty = false;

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
        const student = await getActiveStudentForUser(user.id);
        if (!student || !student.classId || !student.sectionId) {
            empty = true;
        } else {
            matchFilter.classId = student.classId;
            matchFilter.sectionId = student.sectionId;
        }
    } else if (user.role === "parent") {
        const children = await getParentLinkedChildren(user.id);
        if (children.length === 0) {
            empty = true;
        } else {
            let targetChildren = children;
            if (query.studentId) {
                const stuObj = toObjectId(query.studentId, "studentId");
                const matched = children.find((c) => c._id.equals(stuObj));
                if (!matched) {
                    throw new AppError(
                        "You do not have access to this student's diary.",
                        403
                    );
                }
                targetChildren = [matched];
            }

            const pairs = targetChildren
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
            entries: [],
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

    if (query.date) {
        const d = toDateFromKey(query.date);
        const nextDay = new Date(d);
        nextDay.setUTCDate(nextDay.getUTCDate() + 1);
        matchFilter.date = { $gte: d, $lt: nextDay };
    } else if (query.startDate || query.endDate) {
        const dateRange: Record<string, Date> = {};
        if (query.startDate) {
            dateRange.$gte = toDateFromKey(query.startDate);
        }
        if (query.endDate) {
            const end = toDateFromKey(query.endDate);
            end.setUTCDate(end.getUTCDate() + 1);
            dateRange.$lt = end;
        }
        matchFilter.date = dateRange;
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildDiaryLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [
                    { title: regex },
                    { content: regex },
                    { classwork: regex },
                    { homeworkInstructions: regex },
                ],
            },
        });
    }

    const sortDir = query.sortOrder === "asc" ? 1 : -1;
    const sortFieldMap: Record<ListDailyDiariesQuery["sortBy"], string> = {
        date: "date",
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

    const [result] = await getCollection(COLLECTIONS.DAILY_DIARIES)
        .aggregate<{
            metadata: { total: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    return {
        entries: (result?.items ?? []).map(mapDiaryDoc),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const getDailyDiaryFormOptions = async (
    user: AuthenticatedUser
): Promise<DailyDiaryFormOptions> => {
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

        const classIds = assignments.map((a) => a.classId);
        const sectionIds = assignments.map((a) => a.sectionId);
        const subjectIds = assignments.map((a) => a.subjectId);

        const [classes, sections, subjects] = await Promise.all([
            getCollection(COLLECTIONS.CLASSES)
                .find({ _id: { $in: classIds }, isActive: { $ne: false } })
                .sort({ name: 1 })
                .toArray(),
            getCollection(COLLECTIONS.SECTIONS)
                .find({ _id: { $in: sectionIds }, isActive: { $ne: false } })
                .sort({ name: 1 })
                .toArray(),
            getCollection(COLLECTIONS.SUBJECTS)
                .find({ _id: { $in: subjectIds }, isActive: { $ne: false } })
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
