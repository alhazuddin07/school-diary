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
import {
    DAYS_OF_WEEK,
    type DayOfWeek,
    type TimetableEntryItem,
    type TimetableFormOptions,
} from "./timetable.types.js";
import type {
    CreateTimetableInput,
    ListTimetableQuery,
    UpdateTimetableInput,
} from "./timetable.validation.js";

const DAY_ORDER: Record<DayOfWeek, number> = {
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
    sunday: 7,
};

// Serializes concurrent writes per (dayOfWeek) so overlapping range checks cannot race
const dayLocks = new Map<string, Promise<unknown>>();
const withDayLock = async <T>(
    dayOfWeek: string,
    fn: () => Promise<T>
): Promise<T> => {
    const prev = dayLocks.get(dayOfWeek) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    dayLocks.set(
        dayOfWeek,
        next.catch(() => undefined)
    );
    return next;
};

const toObjectId = (id: string, label: string = "ID"): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
    }
    return new ObjectId(id);
};

const toIsoOrNull = (value: unknown): string | null => {
    if (value instanceof Date) return value.toISOString();
    if (typeof value === "string") return value;
    return null;
};

const normalizeDay = (val: unknown): DayOfWeek => {
    return typeof val === "string" && (DAYS_OF_WEEK as readonly string[]).includes(val)
        ? (val as DayOfWeek)
        : "monday";
};

const validateReferencesAndAssignment = async (
    classObjectId: ObjectId,
    sectionObjectId: ObjectId,
    subjectObjectId: ObjectId,
    teacherObjectId: ObjectId
): Promise<void> => {
    const [classDoc, sectionDoc, subjectDoc, teacherDoc, assignmentDoc] =
        await Promise.all([
            getCollection(COLLECTIONS.CLASSES).findOne({ _id: classObjectId }),
            getCollection(COLLECTIONS.SECTIONS).findOne({ _id: sectionObjectId }),
            getCollection(COLLECTIONS.SUBJECTS).findOne({ _id: subjectObjectId }),
            getCollection(COLLECTIONS.TEACHERS).findOne({ _id: teacherObjectId }),
            getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS).findOne({
                teacherId: teacherObjectId,
                classId: classObjectId,
                sectionId: sectionObjectId,
                subjectId: subjectObjectId,
            }),
        ]);

    if (!classDoc || classDoc.isActive === false) {
        throw new AppError("Selected class does not exist or is inactive.", 400);
    }
    if (!sectionDoc || sectionDoc.isActive === false) {
        throw new AppError("Selected section does not exist or is inactive.", 400);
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
        throw new AppError("Selected subject does not exist or is inactive.", 400);
    }
    if (!teacherDoc || teacherDoc.isActive === false) {
        throw new AppError("Selected teacher does not exist or is inactive.", 400);
    }
    if (!assignmentDoc) {
        throw new AppError(
            "Selected teacher is not assigned to teach this subject in this class and section.",
            400
        );
    }
};

const checkScheduleConflicts = async (
    classObjectId: ObjectId,
    sectionObjectId: ObjectId,
    teacherObjectId: ObjectId,
    dayOfWeek: DayOfWeek,
    startTime: string,
    endTime: string,
    excludeId?: ObjectId
): Promise<void> => {
    const timetablesCol = getCollection(COLLECTIONS.TIMETABLES);
    const overlapTimeFilter = {
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
    };
    const baseExclude = excludeId ? { _id: { $ne: excludeId } } : {};

    const [classConflict, teacherConflict] = await Promise.all([
        timetablesCol.findOne({
            ...baseExclude,
            classId: classObjectId,
            sectionId: sectionObjectId,
            dayOfWeek,
            ...overlapTimeFilter,
        }),
        timetablesCol.findOne({
            ...baseExclude,
            teacherId: teacherObjectId,
            dayOfWeek,
            ...overlapTimeFilter,
        }),
    ]);

    if (classConflict) {
        throw new AppError(
            `Class/section already has a scheduled period overlapping ${startTime}–${endTime} on ${dayOfWeek}.`,
            409
        );
    }

    if (teacherConflict) {
        throw new AppError(
            `Teacher is already scheduled for another class overlapping ${startTime}–${endTime} on ${dayOfWeek}.`,
            409
        );
    }
};

const enrichTimetableDocs = async (
    docs: Document[]
): Promise<TimetableEntryItem[]> => {
    if (docs.length === 0) return [];

    const classIds = Array.from(
        new Set(docs.map((d) => d.classId?.toString()).filter(Boolean))
    ).map((id) => new ObjectId(id));
    const sectionIds = Array.from(
        new Set(dIds(docs, "sectionId"))
    ).map((id) => new ObjectId(id));
    const subjectIds = Array.from(
        new Set(dIds(docs, "subjectId"))
    ).map((id) => new ObjectId(id));
    const teacherIds = Array.from(
        new Set(dIds(docs, "teacherId"))
    ).map((id) => new ObjectId(id));

    const [classDocs, sectionDocs, subjectDocs, teacherDocs] = await Promise.all([
        classIds.length > 0
            ? getCollection(COLLECTIONS.CLASSES)
                  .find({ _id: { $in: classIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : Promise.resolve([]),
        sectionIds.length > 0
            ? getCollection(COLLECTIONS.SECTIONS)
                  .find({ _id: { $in: sectionIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : Promise.resolve([]),
        subjectIds.length > 0
            ? getCollection(COLLECTIONS.SUBJECTS)
                  .find(
                      { _id: { $in: subjectIds } },
                      { projection: { _id: 1, name: 1, code: 1 } }
                  )
                  .toArray()
            : Promise.resolve([]),
        teacherIds.length > 0
            ? getCollection(COLLECTIONS.TEACHERS)
                  .find(
                      { _id: { $in: teacherIds } },
                      { projection: { _id: 1, userId: 1, employeeId: 1 } }
                  )
                  .toArray()
            : Promise.resolve([]),
    ]);

    const tUserIds = teacherDocs
        .map((t) => t.userId)
        .filter((id): id is ObjectId => id instanceof ObjectId);
    const userDocs =
        tUserIds.length > 0
            ? await getCollection(COLLECTIONS.USERS)
                  .find({ _id: { $in: tUserIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : [];

    const classMap = new Map(classDocs.map((c) => [c._id.toString(), String(c.name ?? "")]));
    const sectionMap = new Map(sectionDocs.map((s) => [s._id.toString(), String(s.name ?? "")]));
    const subjectMap = new Map(
        subjectDocs.map((s) => [
            s._id.toString(),
            { name: String(s.name ?? ""), code: String(s.code ?? "") },
        ])
    );
    const userMap = new Map(userDocs.map((u) => [u._id.toString(), String(u.name ?? "")]));
    const teacherMap = new Map(
        teacherDocs.map((t) => [
            t._id.toString(),
            {
                name: t.userId ? userMap.get(t.userId.toString()) ?? null : null,
                employeeId:
                    typeof t.employeeId === "string" ? t.employeeId : null,
            },
        ])
    );

    const items = docs.map((doc): TimetableEntryItem => {
        const sub = subjectMap.get(doc.subjectId.toString());
        const teacher = teacherMap.get(doc.teacherId.toString());
        return {
            id: doc._id.toString(),
            classId: doc.classId.toString(),
            className: classMap.get(doc.classId.toString()) ?? null,
            sectionId: doc.sectionId.toString(),
            sectionName: sectionMap.get(doc.sectionId.toString()) ?? null,
            subjectId: doc.subjectId.toString(),
            subjectName: sub?.name ?? null,
            subjectCode: sub?.code ?? null,
            teacherId: doc.teacherId.toString(),
            teacherName: teacher?.name ?? null,
            teacherEmployeeId: teacher?.employeeId ?? null,
            dayOfWeek: normalizeDay(doc.dayOfWeek),
            startTime: String(doc.startTime ?? ""),
            endTime: String(doc.endTime ?? ""),
            room: typeof doc.room === "string" && doc.room ? doc.room : null,
            createdAt: toIsoOrNull(doc.createdAt),
            updatedAt: toIsoOrNull(doc.updatedAt),
        };
    });

    items.sort((a, b) => {
        const dayDiff = DAY_ORDER[a.dayOfWeek] - DAY_ORDER[b.dayOfWeek];
        if (dayDiff !== 0) return dayDiff;
        return a.startTime.localeCompare(b.startTime);
    });

    return items;
};

function dIds(docs: Document[], field: string): string[] {
    const out: string[] = [];
    for (const d of docs) {
        if (d[field] instanceof ObjectId) out.push(d[field].toString());
    }
    return out;
}

export const getTimetableFormOptions = async (
    user: AuthenticatedUser
): Promise<TimetableFormOptions> => {
    if (user.role === "parent") {
        const userObjectId = toObjectId(user.id, "userId");
        const parent = await getCollection(COLLECTIONS.PARENTS).findOne({
            userId: userObjectId,
        });
        if (!parent || parent.isActive === false) {
            return { classes: [], sections: [], subjects: [], teachers: [], assignments: [], children: [] };
        }
        const links = await getCollection(COLLECTIONS.PARENT_STUDENTS)
            .find({ parentId: parent._id })
            .toArray();
        const studentIds = links
            .map((l) => l.studentId)
            .filter((id): id is ObjectId => id instanceof ObjectId);
        const students =
            studentIds.length > 0
                ? await getCollection(COLLECTIONS.STUDENTS)
                      .find({ _id: { $in: studentIds }, isActive: { $ne: false } })
                      .toArray()
                : [];
        const uIds = students.map((s) => s.userId).filter((id): id is ObjectId => id instanceof ObjectId);
        const cIds = students.map((s) => s.classId).filter((id): id is ObjectId => id instanceof ObjectId);
        const sIds = students.map((s) => s.sectionId).filter((id): id is ObjectId => id instanceof ObjectId);

        const [users, classes, sections] = await Promise.all([
            uIds.length > 0 ? getCollection(COLLECTIONS.USERS).find({ _id: { $in: uIds } }).toArray() : Promise.resolve([]),
            cIds.length > 0 ? getCollection(COLLECTIONS.CLASSES).find({ _id: { $in: cIds } }).toArray() : Promise.resolve([]),
            sIds.length > 0 ? getCollection(COLLECTIONS.SECTIONS).find({ _id: { $in: sIds } }).toArray() : Promise.resolve([]),
        ]);
        const uMap = new Map(users.map((u) => [u._id.toString(), String(u.name ?? "Student")]));
        const cMap = new Map(classes.map((c) => [c._id.toString(), String(c.name ?? "")]));
        const sMap = new Map(sections.map((s) => [s._id.toString(), String(s.name ?? "")]));

        return {
            classes: [],
            sections: [],
            subjects: [],
            teachers: [],
            assignments: [],
            children: students.map((st) => ({
                studentId: st._id.toString(),
                studentCode: String(st.studentId ?? ""),
                name: st.userId ? uMap.get(st.userId.toString()) ?? "Student" : "Student",
                classId: st.classId.toString(),
                sectionId: st.sectionId.toString(),
                className: st.classId ? cMap.get(st.classId.toString()) ?? null : null,
                sectionName: st.sectionId ? sMap.get(st.sectionId.toString()) ?? null : null,
            })),
        };
    }

    if (user.role !== "admin") {
        return { classes: [], sections: [], subjects: [], teachers: [], assignments: [], children: [] };
    }

    const [classDocs, sectionDocs, subjectDocs, teacherDocs, assignmentDocs] =
        await Promise.all([
            getCollection(COLLECTIONS.CLASSES)
                .find({ isActive: { $ne: false } })
                .sort({ academicYear: -1, name: 1 })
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
                .find({ isActive: { $ne: false } })
                .toArray(),
            getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS).find({}).toArray(),
        ]);

    const tUserIds = teacherDocs
        .map((t) => t.userId)
        .filter((id): id is ObjectId => id instanceof ObjectId);
    const tUsers =
        tUserIds.length > 0
            ? await getCollection(COLLECTIONS.USERS)
                  .find({ _id: { $in: tUserIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : [];
    const uMap = new Map(tUsers.map((u) => [u._id.toString(), String(u.name ?? "Teacher")]));

    return {
        classes: classDocs.map((c) => ({
            id: c._id.toString(),
            name: String(c.name ?? ""),
            academicYear: String(c.academicYear ?? ""),
        })),
        sections: sectionDocs.map((s) => ({
            id: s._id.toString(),
            classId: s.classId.toString(),
            name: String(s.name ?? ""),
        })),
        subjects: subjectDocs.map((s) => ({
            id: s._id.toString(),
            name: String(s.name ?? ""),
            code: String(s.code ?? ""),
        })),
        teachers: teacherDocs.map((t) => ({
            id: t._id.toString(),
            name: t.userId ? uMap.get(t.userId.toString()) ?? "Teacher" : "Teacher",
            employeeId: String(t.employeeId ?? ""),
        })),
        assignments: assignmentDocs.map((a) => ({
            teacherId: a.teacherId.toString(),
            classId: a.classId.toString(),
            sectionId: a.sectionId.toString(),
            subjectId: a.subjectId.toString(),
        })),
        children: [],
    };
};

export const listTimetable = async (
    user: AuthenticatedUser,
    query: ListTimetableQuery
): Promise<TimetableEntryItem[]> => {
    const conditions: Filter<Document>[] = [];
    let empty = false;

    if (user.role === "admin") {
        if (query.classId) conditions.push({ classId: toObjectId(query.classId, "classId") });
        if (query.sectionId) conditions.push({ sectionId: toObjectId(query.sectionId, "sectionId") });
        if (query.teacherId) conditions.push({ teacherId: toObjectId(query.teacherId, "teacherId") });
    } else if (user.role === "teacher") {
        const userObjectId = toObjectId(user.id, "userId");
        const teacher = await getCollection(COLLECTIONS.TEACHERS).findOne({
            userId: userObjectId,
        });
        if (!teacher || teacher.isActive === false) {
            empty = true;
        } else {
            conditions.push({ teacherId: teacher._id });
        }
    } else if (user.role === "student") {
        const userObjectId = toObjectId(user.id, "userId");
        const student = await getCollection(COLLECTIONS.STUDENTS).findOne({
            userId: userObjectId,
        });
        if (
            !student ||
            student.isActive === false ||
            !(student.classId instanceof ObjectId) ||
            !(student.sectionId instanceof ObjectId)
        ) {
            empty = true;
        } else {
            conditions.push({
                classId: student.classId,
                sectionId: student.sectionId,
            });
        }
    } else if (user.role === "parent") {
        const userObjectId = toObjectId(user.id, "userId");
        const parent = await getCollection(COLLECTIONS.PARENTS).findOne({
            userId: userObjectId,
        });
        if (!parent || parent.isActive === false) {
            empty = true;
        } else {
            const links = await getCollection(COLLECTIONS.PARENT_STUDENTS)
                .find({ parentId: parent._id })
                .toArray();
            const linkedIds = links
                .map((l) => l.studentId)
                .filter((id): id is ObjectId => id instanceof ObjectId);
            let children =
                linkedIds.length > 0
                    ? await getCollection(COLLECTIONS.STUDENTS)
                          .find({ _id: { $in: linkedIds }, isActive: { $ne: false } })
                          .toArray()
                    : [];

            if (query.studentId) {
                const targetId = toObjectId(query.studentId, "studentId");
                const matched = children.filter((c) => c._id.equals(targetId));
                if (matched.length === 0) {
                    throw new AppError(
                        "You do not have permission to view this student's timetable.",
                        403
                    );
                }
                children = matched;
            }

            const validChildren = children.filter(
                (c) =>
                    c.classId instanceof ObjectId &&
                    c.sectionId instanceof ObjectId
            );

            if (validChildren.length === 0) {
                empty = true;
            } else {
                conditions.push({
                    $or: validChildren.map((c) => ({
                        classId: c.classId,
                        sectionId: c.sectionId,
                    })),
                });
            }
        }
    } else {
        empty = true;
    }

    if (empty) return [];

    if (query.dayOfWeek !== "all") {
        conditions.push({ dayOfWeek: query.dayOfWeek });
    }

    const filter: Filter<Document> =
        conditions.length > 0 ? { $and: conditions } : {};

    const docs = await getCollection(COLLECTIONS.TIMETABLES)
        .find(filter)
        .toArray();

    return enrichTimetableDocs(docs);
};

export const createTimetableEntry = async (
    user: AuthenticatedUser,
    input: CreateTimetableInput
): Promise<TimetableEntryItem> => {
    const classObjectId = toObjectId(input.classId, "classId");
    const sectionObjectId = toObjectId(input.sectionId, "sectionId");
    const subjectObjectId = toObjectId(input.subjectId, "subjectId");
    const teacherObjectId = toObjectId(input.teacherId, "teacherId");

    await validateReferencesAndAssignment(
        classObjectId,
        sectionObjectId,
        subjectObjectId,
        teacherObjectId
    );

    return withDayLock(input.dayOfWeek, async () => {
        await checkScheduleConflicts(
            classObjectId,
            sectionObjectId,
            teacherObjectId,
            input.dayOfWeek,
            input.startTime,
            input.endTime
        );

        const now = new Date();
        try {
            const res = await getCollection(COLLECTIONS.TIMETABLES).insertOne({
                classId: classObjectId,
                sectionId: sectionObjectId,
                subjectId: subjectObjectId,
                teacherId: teacherObjectId,
                dayOfWeek: input.dayOfWeek,
                startTime: input.startTime,
                endTime: input.endTime,
                room: input.room?.trim() ?? "",
                createdBy: toObjectId(user.id, "createdBy"),
                createdAt: now,
                updatedAt: now,
            });

            // Post-insert overlap verification for multi-instance safety
            const timetablesCol = getCollection(COLLECTIONS.TIMETABLES);
            const raceConflict = await timetablesCol.findOne({
                _id: { $lt: res.insertedId },
                dayOfWeek: input.dayOfWeek,
                startTime: { $lt: input.endTime },
                endTime: { $gt: input.startTime },
                $or: [
                    { classId: classObjectId, sectionId: sectionObjectId },
                    { teacherId: teacherObjectId },
                ],
            });
            if (raceConflict) {
                await timetablesCol.deleteOne({ _id: res.insertedId });
                throw new AppError(
                    "Schedule conflict: class/section or teacher already has a period at this time.",
                    409
                );
            }

            const created = await timetablesCol.findOne({
                _id: res.insertedId,
            });
            const [enriched] = await enrichTimetableDocs(created ? [created] : []);
            return enriched;
        } catch (error) {
            if (error instanceof MongoServerError && error.code === 11000) {
                throw new AppError(
                    "Schedule conflict: class/section or teacher already has a period at this time.",
                    409
                );
            }
            throw error;
        }
    });
};

export const updateTimetableEntry = async (
    id: string,
    input: UpdateTimetableInput
): Promise<TimetableEntryItem> => {
    const entryObjectId = toObjectId(id, "timetable entry ID");
    const existing = await getCollection(COLLECTIONS.TIMETABLES).findOne({
        _id: entryObjectId,
    });
    if (!existing) {
        throw new AppError("Timetable entry not found.", 404);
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
    const nextTeacherId = input.teacherId
        ? toObjectId(input.teacherId, "teacherId")
        : (existing.teacherId as ObjectId);
    const nextDay = input.dayOfWeek ?? normalizeDay(existing.dayOfWeek);
    const nextStart = input.startTime ?? String(existing.startTime);
    const nextEnd = input.endTime ?? String(existing.endTime);

    if (nextEnd <= nextStart) {
        throw new AppError("End time must be later than start time.", 400);
    }

    await validateReferencesAndAssignment(
        nextClassId,
        nextSectionId,
        nextSubjectId,
        nextTeacherId
    );

    return withDayLock(nextDay, async () => {
        await checkScheduleConflicts(
            nextClassId,
            nextSectionId,
            nextTeacherId,
            nextDay,
            nextStart,
            nextEnd,
            entryObjectId
        );

        try {
            await getCollection(COLLECTIONS.TIMETABLES).updateOne(
                { _id: entryObjectId },
                {
                    $set: {
                        classId: nextClassId,
                        sectionId: nextSectionId,
                        subjectId: nextSubjectId,
                        teacherId: nextTeacherId,
                        dayOfWeek: nextDay,
                        startTime: nextStart,
                        endTime: nextEnd,
                        room:
                            input.room !== undefined
                                ? input.room.trim()
                                : String(existing.room ?? ""),
                        updatedAt: new Date(),
                    },
                }
            );

            const updated = await getCollection(COLLECTIONS.TIMETABLES).findOne({
                _id: entryObjectId,
            });
            const [enriched] = await enrichTimetableDocs(updated ? [updated] : []);
            return enriched;
        } catch (error) {
            if (error instanceof MongoServerError && error.code === 11000) {
                throw new AppError(
                    "Schedule conflict: class/section or teacher already has a period at this time.",
                    409
                );
            }
            throw error;
        }
    });
};

export const deleteTimetableEntry = async (id: string): Promise<void> => {
    const entryObjectId = toObjectId(id, "timetable entry ID");
    const res = await getCollection(COLLECTIONS.TIMETABLES).deleteOne({
        _id: entryObjectId,
    });
    if (res.deletedCount === 0) {
        throw new AppError("Timetable entry not found.", 404);
    }
};
