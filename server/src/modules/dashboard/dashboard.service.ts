import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import type { ChildHomeworkStatus } from "../homework/homework.types.js";
import {
    ACTIVITY_STATUSES,
    TARGET_AUDIENCES,
} from "../activities/activities.types.js";
import type { AuthenticatedUser } from "../../types/auth.types.js";
import AppError from "../../utils/app-error.js";
import type {
    ActivityCoordinatorDashboardData,
    ActivityItem,
    AdminClassAttendanceItem,
    AdminCountBreakdown,
    AdminDashboardData,
    AdminRecentAttendanceItem,
    AdminRecentParentLinkItem,
    AdminRecentStudentItem,
    AdminRecentSubmissionItem,
    AdminRecentTeacherItem,
    AssignedSubjectItem,
    AttendanceSummary,
    DashboardData,
    DashboardPublishedResultItem,
    DashboardTimetableItem,
    DiaryEntryItem,
    ExamItem,
    HomeworkItem,
    NoticeDashboardItem,
    ParentDashboardData,
    StudentAttendanceItem,
    StudentDashboardData,
    StudentHomeworkDashboardItem,
    StudentHomeworkStats,
    TeacherDashboardData,
} from "./dashboard.types.js";

import {
    getDhakaDateKey,
    getDhakaDateTimeNow,
    getDhakaDayOfWeek,
    getDhakaTodayUtcRange,
} from "../../utils/date-utils.js";

const EMPTY_ATTENDANCE: AttendanceSummary = {
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    total: 0,
};

const toObjectId = (id: string): ObjectId | null => {
    return ObjectId.isValid(id) ? new ObjectId(id) : null;
};

const toIsoString = (value: unknown): string => {
    if (value instanceof Date) {
        return value.toISOString();
    }
    if (typeof value === "string") {
        return value;
    }
    return new Date().toISOString();
};

const getTodayRange = (): { startOfToday: Date; endOfToday: Date } => {
    const { startOfToday, endOfToday } = getDhakaTodayUtcRange();
    return { startOfToday, endOfToday };
};

const fetchNameMap = async (
    collectionName: (typeof COLLECTIONS)[keyof typeof COLLECTIONS],
    ids: ObjectId[],
    fieldName: string = "name"
): Promise<Map<string, string>> => {
    if (ids.length === 0) {
        return new Map();
    }

    const docs = await getCollection(collectionName)
        .find({ _id: { $in: ids } })
        .toArray();

    const map = new Map<string, string>();
    for (const doc of docs) {
        const value = doc[fieldName];
        if (typeof value === "string") {
            map.set(doc._id.toString(), value);
        }
    }
    return map;
};

const uniqueObjectIds = (values: unknown[]): ObjectId[] => {
    const seen = new Set<string>();
    const result: ObjectId[] = [];

    for (const val of values) {
        if (val instanceof ObjectId) {
            const key = val.toString();
            if (!seen.has(key)) {
                seen.add(key);
                result.push(val);
            }
        }
    }

    return result;
};

const buildAttendanceSummary = async (
    matchFilter: Filter<Document>
): Promise<AttendanceSummary> => {
    const rows = await getCollection(COLLECTIONS.ATTENDANCE)
        .aggregate<{ _id: string; count: number }>([
            { $match: matchFilter },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ])
        .toArray();

    const summary: AttendanceSummary = { ...EMPTY_ATTENDANCE };

    for (const row of rows) {
        if (
            row._id === "present" ||
            row._id === "absent" ||
            row._id === "late" ||
            row._id === "excused"
        ) {
            summary[row._id] = row.count;
            summary.total += row.count;
        }
    }

    return summary;
};

const enrichDiaries = async (docs: Document[]): Promise<DiaryEntryItem[]> => {
    if (docs.length === 0) {
        return [];
    }

    const classIds = uniqueObjectIds(docs.map((d) => d.classId));
    const sectionIds = uniqueObjectIds(docs.map((d) => d.sectionId));
    const subjectIds = uniqueObjectIds(docs.map((d) => d.subjectId));
    const teacherIds = uniqueObjectIds(docs.map((d) => d.teacherId));

    const [classMap, sectionMap, subjectMap, teacherDocs] = await Promise.all([
        fetchNameMap(COLLECTIONS.CLASSES, classIds),
        fetchNameMap(COLLECTIONS.SECTIONS, sectionIds),
        fetchNameMap(COLLECTIONS.SUBJECTS, subjectIds),
        teacherIds.length > 0
            ? getCollection(COLLECTIONS.TEACHERS)
                  .find({ _id: { $in: teacherIds } }, { projection: { _id: 1, userId: 1 } })
                  .toArray()
            : Promise.resolve([]),
    ]);

    const teacherUserIds = uniqueObjectIds(teacherDocs.map((t) => t.userId));
    const teacherUserMap = await fetchNameMap(COLLECTIONS.USERS, teacherUserIds);
    const teacherNameMap = new Map<string, string>();
    for (const t of teacherDocs) {
        if (t.userId instanceof ObjectId) {
            const name = teacherUserMap.get(t.userId.toString());
            if (name) {
                teacherNameMap.set(t._id.toString(), name);
            }
        }
    }

    return docs.map((doc) => ({
        id: doc._id.toString(),
        title: String(doc.title ?? ""),
        content: String(doc.content ?? doc.description ?? ""),
        date: toIsoString(doc.date),
        className: doc.classId ? classMap.get(doc.classId.toString()) ?? null : null,
        sectionName: doc.sectionId ? sectionMap.get(doc.sectionId.toString()) ?? null : null,
        subjectName: doc.subjectId ? subjectMap.get(doc.subjectId.toString()) ?? null : null,
        teacherName: doc.teacherId ? teacherNameMap.get(doc.teacherId.toString()) ?? null : null,
        classwork: typeof doc.classwork === "string" && doc.classwork.trim() ? doc.classwork : null,
        homeworkInstructions:
            typeof doc.homeworkInstructions === "string" && doc.homeworkInstructions.trim()
                ? doc.homeworkInstructions
                : null,
    }));
};

const enrichHomework = async (docs: Document[]): Promise<HomeworkItem[]> => {
    if (docs.length === 0) {
        return [];
    }

    const classIds = uniqueObjectIds(docs.map((d) => d.classId));
    const sectionIds = uniqueObjectIds(docs.map((d) => d.sectionId));
    const subjectIds = uniqueObjectIds(docs.map((d) => d.subjectId));

    const [classMap, sectionMap, subjectMap] = await Promise.all([
        fetchNameMap(COLLECTIONS.CLASSES, classIds),
        fetchNameMap(COLLECTIONS.SECTIONS, sectionIds),
        fetchNameMap(COLLECTIONS.SUBJECTS, subjectIds),
    ]);

    return docs.map((doc) => ({
        id: doc._id.toString(),
        title: String(doc.title ?? ""),
        description: String(doc.description ?? ""),
        dueDate: toIsoString(doc.dueDate),
        className: doc.classId ? classMap.get(doc.classId.toString()) ?? null : null,
        sectionName: doc.sectionId ? sectionMap.get(doc.sectionId.toString()) ?? null : null,
        subjectName: doc.subjectId ? subjectMap.get(doc.subjectId.toString()) ?? null : null,
    }));
};

const HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const parseTimeToMinutes = (value: unknown): number | null => {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!HH_MM_REGEX.test(trimmed)) return null;
    const [hours, mins] = trimmed.split(":").map(Number);
    return hours * 60 + mins;
};

const getActivityDateKey = (doc: Document): string | null => {
    if (
        typeof doc.eventDateKey === "string" &&
        DATE_KEY_REGEX.test(doc.eventDateKey.trim())
    ) {
        return doc.eventDateKey.trim();
    }
    if (doc.date instanceof Date && !Number.isNaN(doc.date.getTime())) {
        return doc.date.toISOString().slice(0, 10);
    }
    if (typeof doc.date === "string") {
        const parsed = new Date(doc.date);
        if (!Number.isNaN(parsed.getTime())) {
            return parsed.toISOString().slice(0, 10);
        }
    }
    return null;
};

type ActivityTimeClassification = "upcoming" | "ongoing" | "ended";

const classifyPublishedActivityByDhakaTime = (
    doc: Document,
    nowDateKey: string,
    nowMinutes: number
): ActivityTimeClassification => {
    const activityDateKey = getActivityDateKey(doc);
    if (!activityDateKey) {
        return "ended";
    }
    if (activityDateKey > nowDateKey) {
        return "upcoming";
    }
    if (activityDateKey < nowDateKey) {
        return "ended";
    }

    const startMinutes = parseTimeToMinutes(doc.startTime);
    const endMinutes = parseTimeToMinutes(doc.endTime);

    if (
        startMinutes !== null &&
        endMinutes !== null &&
        endMinutes > startMinutes
    ) {
        if (nowMinutes < startMinutes) {
            return "upcoming";
        }
        if (nowMinutes < endMinutes) {
            return "ongoing";
        }
        return "ended";
    }

    // Missing or invalid interval for today: do not invent times and do not
    // classify as ongoing. Only mark upcoming if a valid startTime is ahead.
    if (startMinutes !== null && nowMinutes < startMinutes) {
        return "upcoming";
    }
    return "ended";
};

const mapActivities = (docs: Document[]): ActivityItem[] => {
    return docs.map((doc) => ({
        id: doc._id.toString(),
        title: String(doc.title ?? ""),
        description: String(doc.description ?? ""),
        date: toIsoString(doc.date),
        location: String(doc.location ?? ""),
        activityType:
            typeof doc.activityType === "string" ? doc.activityType : undefined,
        startTime:
            typeof doc.startTime === "string" &&
            HH_MM_REGEX.test(doc.startTime.trim())
                ? doc.startTime.trim()
                : undefined,
        endTime:
            typeof doc.endTime === "string" &&
            HH_MM_REGEX.test(doc.endTime.trim())
                ? doc.endTime.trim()
                : undefined,
        // Preserve valid stored statuses; never silently label missing or
        // unknown statuses as "published" (consistent with status: "published"
        // queries and unknownStatusActivitiesCount).
        targetAudience:
            typeof doc.targetAudience === "string" &&
            (TARGET_AUDIENCES as readonly string[]).includes(doc.targetAudience)
                ? doc.targetAudience
                : "all",
        status:
            typeof doc.status === "string" &&
            (ACTIVITY_STATUSES as readonly string[]).includes(doc.status)
                ? doc.status
                : "unknown",
    }));
};

const fetchPublishedActivitiesForAudience = async (
    audienceTargets: string[],
    classIds: ObjectId[]
): Promise<ActivityItem[]> => {
    const { startOfToday } = getTodayRange();
    const audienceOr: Filter<Document>[] = audienceTargets.map((t) => ({
        targetAudience: t,
    }));
    if (classIds.length > 0) {
        audienceOr.push({
            targetAudience: "selected_classes",
            classIds: { $in: classIds },
        });
    }

    const docs = await getCollection(COLLECTIONS.ACTIVITIES)
        .find({
            status: "published",
            date: { $gte: startOfToday },
            $or: audienceOr,
        })
        .sort({ date: 1, startTime: 1 })
        .limit(5)
        .toArray();

    return mapActivities(docs);
};

const mapNotices = (docs: Document[]): NoticeDashboardItem[] => {
    return docs.map((doc) => ({
        id: doc._id.toString(),
        title: String(doc.title ?? ""),
        content: String(doc.content ?? ""),
        category: String(doc.category ?? "general"),
        targetAudience: String(doc.targetAudience ?? "all"),
        publishAt: doc.publishAt ? toIsoString(doc.publishAt) : null,
        expiryDate: doc.expiryDate ? toIsoString(doc.expiryDate) : null,
        createdAt: toIsoString(doc.createdAt),
    }));
};

const fetchPublishedNoticesForAudience = async (
    audienceTargets: string[],
    classIds: ObjectId[]
): Promise<NoticeDashboardItem[]> => {
    const { startOfToday, endOfToday } = getTodayRange();
    const audienceOr: Filter<Document>[] = audienceTargets.map((t) => ({
        targetAudience: t,
    }));
    if (classIds.length > 0) {
        audienceOr.push({
            targetAudience: "selected_classes",
            classIds: { $in: classIds },
        });
    }

    const docs = await getCollection(COLLECTIONS.NOTICES)
        .find({
            $and: [
                { status: "published" },
                {
                    $or: [
                        { publishAt: { $exists: false } },
                        { publishAt: null },
                        { publishAt: { $lte: endOfToday } },
                    ],
                },
                {
                    $or: [
                        { expiryDate: { $exists: false } },
                        { expiryDate: null },
                        { expiryDate: { $gte: startOfToday } },
                    ],
                },
                { $or: audienceOr },
            ],
        })
        .sort({ publishAt: -1, createdAt: -1 })
        .limit(5)
        .toArray();

    return mapNotices(docs);
};

const fetchRecentPublishedResultsForStudents = async (
    students: Document[]
): Promise<DashboardPublishedResultItem[]> => {
    if (students.length === 0) return [];

    const userIds = uniqueObjectIds(students.map((s) => s.userId));
    const userMap = await fetchNameMap(COLLECTIONS.USERS, userIds);

    // Select results per student before merging so one student's recent
    // exams cannot crowd out another student's results. Visibility rules
    // are unchanged: published exams in the student's own class only,
    // with result rows restricted to that student.
    const itemsByStudent = await Promise.all(
        students.map(async (student) => {
            const studentObjectId =
                student._id instanceof ObjectId ? student._id : null;
            const classIds = uniqueObjectIds([student.classId]);
            if (!studentObjectId || classIds.length === 0) {
                return [];
            }

            const stuResultDocs = await getCollection(COLLECTIONS.RESULTS)
                .find({ studentId: studentObjectId })
                .toArray();
            if (stuResultDocs.length === 0) {
                return [];
            }

            const examIds = uniqueObjectIds(
                stuResultDocs.map((r) => r.examId)
            );
            if (examIds.length === 0) {
                return [];
            }

            // Every exam returned here has at least one result row for
            // this student, so the per-student limit of 5 cannot be
            // consumed by exams this student did not take part in.
            const publishedExams = await getCollection(COLLECTIONS.EXAMS)
                .find({
                    _id: { $in: examIds },
                    status: "published",
                    classId: { $in: classIds },
                })
                .sort({ startDate: -1 })
                .limit(5)
                .toArray();
            if (publishedExams.length === 0) {
                return [];
            }

            const items: DashboardPublishedResultItem[] = [];
            for (const exam of publishedExams) {
                const stuResults = stuResultDocs.filter(
                    (r) =>
                        r.examId instanceof ObjectId &&
                        r.examId.equals(exam._id)
                );
                if (stuResults.length === 0) continue;

                let totalObtained = 0;
                let totalPossible = 0;
                let allPassed = true;
                for (const r of stuResults) {
                    const m = Number(r.marksObtained ?? 0);
                    const t = Number(r.totalMarks ?? 100);
                    const p = Number(r.passMarks ?? 33);
                    totalObtained += m;
                    totalPossible += t;
                    if (m < p) allPassed = false;
                }
                const pct =
                    totalPossible > 0
                        ? Math.round((totalObtained / totalPossible) * 1000) / 10
                        : 0;
                let grade = "F";
                if (allPassed) {
                    if (pct >= 90) grade = "A+";
                    else if (pct >= 80) grade = "A";
                    else if (pct >= 70) grade = "B";
                    else if (pct >= 60) grade = "C";
                    else if (pct >= 50) grade = "D";
                    else grade = "E";
                }

                items.push({
                    examId: exam._id.toString(),
                    examTitle: String(exam.name ?? ""),
                    examDate: toIsoString(exam.startDate),
                    studentId: studentObjectId.toString(),
                    studentName: student.userId
                        ? userMap.get(student.userId.toString()) ?? "Student"
                        : "Student",
                    totalObtained,
                    totalPossible,
                    overallPercentage: pct,
                    overallGrade: grade,
                    overallPassed: allPassed,
                });
            }

            return items;
        })
    );

    return itemsByStudent
        .flat()
        .sort(
            (a, b) =>
                (Date.parse(b.examDate) || 0) - (Date.parse(a.examDate) || 0)
        );
};

const getTodayDayOfWeek = (): string => {
    return getDhakaDayOfWeek();
};

const fetchTodayTimetable = async (
    matchFilter: Filter<Document>
): Promise<DashboardTimetableItem[]> => {
    const dayOfWeek = getTodayDayOfWeek();
    const docs = await getCollection(COLLECTIONS.TIMETABLES)
        .find({ ...matchFilter, dayOfWeek })
        .sort({ startTime: 1 })
        .limit(8)
        .toArray();
    if (docs.length === 0) return [];

    const classIds = uniqueObjectIds(docs.map((d) => d.classId));
    const sectionIds = uniqueObjectIds(docs.map((d) => d.sectionId));
    const subjectIds = uniqueObjectIds(docs.map((d) => d.subjectId));
    const teacherIds = uniqueObjectIds(docs.map((d) => d.teacherId));

    const [classMap, sectionMap, subjectMap, teacherDocs] = await Promise.all([
        fetchNameMap(COLLECTIONS.CLASSES, classIds),
        fetchNameMap(COLLECTIONS.SECTIONS, sectionIds),
        fetchNameMap(COLLECTIONS.SUBJECTS, subjectIds),
        teacherIds.length > 0
            ? getCollection(COLLECTIONS.TEACHERS)
                  .find({ _id: { $in: teacherIds } }, { projection: { _id: 1, userId: 1 } })
                  .toArray()
            : Promise.resolve([]),
    ]);
    const tUserIds = uniqueObjectIds(teacherDocs.map((t) => t.userId));
    const tUserMap = await fetchNameMap(COLLECTIONS.USERS, tUserIds);
    const tNameMap = new Map<string, string>();
    for (const t of teacherDocs) {
        if (t.userId instanceof ObjectId) {
            const n = tUserMap.get(t.userId.toString());
            if (n) tNameMap.set(t._id.toString(), n);
        }
    }

    return docs.map((d) => ({
        id: d._id.toString(),
        dayOfWeek: String(d.dayOfWeek ?? dayOfWeek),
        startTime: String(d.startTime ?? ""),
        endTime: String(d.endTime ?? ""),
        subjectName: d.subjectId ? subjectMap.get(d.subjectId.toString()) ?? null : null,
        className: d.classId ? classMap.get(d.classId.toString()) ?? null : null,
        sectionName: d.sectionId ? sectionMap.get(d.sectionId.toString()) ?? null : null,
        teacherName: d.teacherId ? tNameMap.get(d.teacherId.toString()) ?? null : null,
        room: typeof d.room === "string" && d.room ? d.room : null,
    }));
};

const computeAttendancePct = (summary: AttendanceSummary): number | null => {
    if (summary.total <= 0) return null;
    return Math.round(((summary.present + summary.late) / summary.total) * 100);
};

const countActiveBreakdown = async (
    collectionName: (typeof COLLECTIONS)[keyof typeof COLLECTIONS]
): Promise<AdminCountBreakdown> => {
    const col = getCollection(collectionName);
    const [total, inactive] = await Promise.all([
        col.countDocuments({}),
        col.countDocuments({ isActive: false }),
    ]);
    return {
        total,
        active: Math.max(0, total - inactive),
        inactive,
    };
};

const getAdminDashboard = async (): Promise<AdminDashboardData> => {
    const usersCol = getCollection(COLLECTIONS.USERS);
    const classesCol = getCollection(COLLECTIONS.CLASSES);
    const sectionsCol = getCollection(COLLECTIONS.SECTIONS);
    const subjectsCol = getCollection(COLLECTIONS.SUBJECTS);
    const parentsCol = getCollection(COLLECTIONS.PARENTS);
    const parentLinksCol = getCollection(COLLECTIONS.PARENT_STUDENTS);
    const attendanceCol = getCollection(COLLECTIONS.ATTENDANCE);
    const homeworkCol = getCollection(COLLECTIONS.HOMEWORK);
    const submissionsCol = getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS);
    const studentsCol = getCollection(COLLECTIONS.STUDENTS);
    const teachersCol = getCollection(COLLECTIONS.TEACHERS);
    const diariesCol = getCollection(COLLECTIONS.DAILY_DIARIES);
    const activitiesCol = getCollection(COLLECTIONS.ACTIVITIES);
    const examsCol = getCollection(COLLECTIONS.EXAMS);

    const { startOfToday, endOfToday } = getTodayRange();

    const [
        studentsStats,
        teachersStats,
        parentsStatsBase,
        linksCount,
        classesStats,
        sectionsStats,
        subjectsStats,
        totalUsers,
        inactiveUsers,
        overallAttendance,
        todayAttendanceSummary,
        classAttendanceRows,
        recentAttendanceDocs,
        totalHomework,
        submissionStatusRows,
        recentStudentDocs,
        recentTeacherDocs,
        recentDiaryDocs,
        recentHomeworkDocs,
        recentSubmissionDocs,
        recentParentLinkDocs,
        recentActivityDocs,
        examStatusRows,
        upcomingExamsCount,
    ] = await Promise.all([
        countActiveBreakdown(COLLECTIONS.STUDENTS),
        countActiveBreakdown(COLLECTIONS.TEACHERS),
        countActiveBreakdown(COLLECTIONS.PARENTS),
        parentLinksCol.countDocuments({}),
        countActiveBreakdown(COLLECTIONS.CLASSES),
        countActiveBreakdown(COLLECTIONS.SECTIONS),
        countActiveBreakdown(COLLECTIONS.SUBJECTS),
        usersCol.countDocuments({}),
        usersCol.countDocuments({ isActive: false }),
        buildAttendanceSummary({}),
        buildAttendanceSummary({
            date: { $gte: startOfToday, $lte: endOfToday },
        }),
        attendanceCol
            .aggregate<{
                _id: ObjectId;
                present: number;
                absent: number;
                late: number;
                excused: number;
                total: number;
            }>([
                { $match: { classId: { $type: "objectId" } } },
                {
                    $group: {
                        _id: "$classId",
                        present: {
                            $sum: { $cond: [{ $eq: ["$status", "present"] }, 1, 0] },
                        },
                        absent: {
                            $sum: { $cond: [{ $eq: ["$status", "absent"] }, 1, 0] },
                        },
                        late: {
                            $sum: { $cond: [{ $eq: ["$status", "late"] }, 1, 0] },
                        },
                        excused: {
                            $sum: { $cond: [{ $eq: ["$status", "excused"] }, 1, 0] },
                        },
                        // Denominator parity with buildAttendanceSummary:
                        // only the four recognized statuses count.
                        total: {
                            $sum: {
                                $cond: [
                                    {
                                        $in: [
                                            "$status",
                                            [
                                                "present",
                                                "absent",
                                                "late",
                                                "excused",
                                            ],
                                        ],
                                    },
                                    1,
                                    0,
                                ],
                            },
                        },
                    },
                },
                { $sort: { total: -1 } },
                { $limit: 8 },
            ])
            .toArray(),
        attendanceCol
            .find({})
            .sort({ date: -1, createdAt: -1 })
            .limit(6)
            .toArray(),
        homeworkCol.countDocuments({}),
        submissionsCol
            .aggregate<{ _id: string | null; count: number }>([
                {
                    $group: {
                        _id: "$evaluationStatus",
                        count: { $sum: 1 },
                    },
                },
            ])
            .toArray(),
        studentsCol.find({}).sort({ createdAt: -1, _id: -1 }).limit(5).toArray(),
        teachersCol.find({}).sort({ createdAt: -1, _id: -1 }).limit(5).toArray(),
        diariesCol.find({}).sort({ date: -1, createdAt: -1 }).limit(5).toArray(),
        homeworkCol.find({}).sort({ createdAt: -1, _id: -1 }).limit(5).toArray(),
        submissionsCol
            .find({})
            .sort({ updatedAt: -1, submittedAt: -1, _id: -1 })
            .limit(5)
            .toArray(),
        parentLinksCol
            .find({})
            .sort({ createdAt: -1, _id: -1 })
            .limit(5)
            .toArray(),
        activitiesCol.find({}).sort({ date: -1 }).limit(5).toArray(),
        examsCol
            .aggregate<{ _id: string | null; count: number }>([
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 },
                    },
                },
            ])
            .toArray(),
        // Upcoming uses normalized status semantics (matching the
        // breakdown below and normalizeExamStatus in exams): published,
        // plus scheduled and any missing/unknown status (treated as
        // scheduled) — i.e. anything not draft/published.
        examsCol.countDocuments({
            $or: [
                { status: "published" },
                { status: { $nin: ["draft", "published"] } },
            ],
            endDate: { $gte: startOfToday },
        }),
    ]);

    // Batch lookup IDs for recent items without loading entire collections
    const attStudentIds = uniqueObjectIds(recentAttendanceDocs.map((a) => a.studentId));
    const subStudentIds = uniqueObjectIds(recentSubmissionDocs.map((s) => s.studentId));
    const linkStudentIds = uniqueObjectIds(recentParentLinkDocs.map((l) => l.studentId));
    const allNeededStudentIds = uniqueObjectIds([
        ...attStudentIds,
        ...subStudentIds,
        ...linkStudentIds,
    ]);

    const linkParentIds = uniqueObjectIds(recentParentLinkDocs.map((l) => l.parentId));
    const subHomeworkIds = uniqueObjectIds(recentSubmissionDocs.map((s) => s.homeworkId));

    const [neededStudentDocs, neededParentDocs, neededHomeworkDocs] =
        await Promise.all([
            allNeededStudentIds.length > 0
                ? studentsCol
                      .find(
                          { _id: { $in: allNeededStudentIds } },
                          { projection: { _id: 1, userId: 1, studentId: 1 } }
                      )
                      .toArray()
                : Promise.resolve([]),
            linkParentIds.length > 0
                ? parentsCol
                      .find(
                          { _id: { $in: linkParentIds } },
                          { projection: { _id: 1, userId: 1 } }
                      )
                      .toArray()
                : Promise.resolve([]),
            subHomeworkIds.length > 0
                ? homeworkCol
                      .find(
                          { _id: { $in: subHomeworkIds } },
                          { projection: { _id: 1, title: 1 } }
                      )
                      .toArray()
                : Promise.resolve([]),
        ]);

    const userIdsToFetch = uniqueObjectIds([
        ...recentStudentDocs.map((s) => s.userId),
        ...recentTeacherDocs.map((t) => t.userId),
        ...neededStudentDocs.map((s) => s.userId),
        ...neededParentDocs.map((p) => p.userId),
    ]);

    const classIdsToFetch = uniqueObjectIds([
        ...classAttendanceRows.map((r) => r._id),
        ...recentAttendanceDocs.map((a) => a.classId),
        ...recentStudentDocs.map((s) => s.classId),
    ]);

    const sectionIdsToFetch = uniqueObjectIds([
        ...recentAttendanceDocs.map((a) => a.sectionId),
        ...recentStudentDocs.map((s) => s.sectionId),
    ]);

    const [
        userNameMap,
        classNameMap,
        sectionNameMap,
        recentDiaryEntries,
        recentHomework,
    ] = await Promise.all([
        fetchNameMap(COLLECTIONS.USERS, userIdsToFetch),
        fetchNameMap(COLLECTIONS.CLASSES, classIdsToFetch),
        fetchNameMap(COLLECTIONS.SECTIONS, sectionIdsToFetch),
        enrichDiaries(recentDiaryDocs),
        enrichHomework(recentHomeworkDocs),
    ]);

    const studentDocMap = new Map(
        neededStudentDocs.map((s) => [s._id.toString(), s])
    );
    const parentDocMap = new Map(
        neededParentDocs.map((p) => [p._id.toString(), p])
    );
    const homeworkTitleMap = new Map(
        neededHomeworkDocs.map((h) => [h._id.toString(), String(h.title ?? "Homework")])
    );

    const resolveStudentName = (studentId: unknown): string => {
        if (!(studentId instanceof ObjectId)) return "Student";
        const stu = studentDocMap.get(studentId.toString());
        if (!stu || !(stu.userId instanceof ObjectId)) return "Student";
        return userNameMap.get(stu.userId.toString()) ?? "Student";
    };

    const classAttendance: AdminClassAttendanceItem[] = classAttendanceRows.map(
        (row) => {
            const pct =
                row.total > 0
                    ? Math.round(((row.present + row.late) / row.total) * 100)
                    : 0;
            return {
                classId: row._id.toString(),
                className: classNameMap.get(row._id.toString()) ?? "Unknown Class",
                present: row.present,
                absent: row.absent,
                late: row.late,
                excused: row.excused,
                total: row.total,
                percentage: pct,
            };
        }
    );

    const recentAttendance: AdminRecentAttendanceItem[] = recentAttendanceDocs.map(
        (doc) => {
            const stu =
                doc.studentId instanceof ObjectId
                    ? studentDocMap.get(doc.studentId.toString())
                    : undefined;
            return {
                id: doc._id.toString(),
                studentName: resolveStudentName(doc.studentId),
                studentCode: String(stu?.studentId ?? ""),
                className:
                    doc.classId instanceof ObjectId
                        ? classNameMap.get(doc.classId.toString()) ?? null
                        : null,
                sectionName:
                    doc.sectionId instanceof ObjectId
                        ? sectionNameMap.get(doc.sectionId.toString()) ?? null
                        : null,
                date: toIsoString(doc.date),
                status:
                    doc.status === "present" ||
                    doc.status === "absent" ||
                    doc.status === "late" ||
                    doc.status === "excused"
                        ? doc.status
                        : typeof doc.status === "string" && doc.status !== ""
                          ? doc.status
                          : "unknown",
            };
        }
    );

    let totalSubmissions = 0;
    let pendingEvaluation = 0;
    let evaluated = 0;
    let returned = 0;
    for (const row of submissionStatusRows) {
        totalSubmissions += row.count;
        if (row._id === "evaluated") {
            evaluated += row.count;
        } else if (row._id === "returned") {
            returned += row.count;
        } else {
            pendingEvaluation += row.count;
        }
    }

    // Unknown/missing statuses count as scheduled, mirroring
    // normalizeExamStatus in the exams module, so
    // draft + scheduled + published always equals total. Upcoming is a
    // subset of scheduled + published (not yet ended), not an
    // additional disjoint category.
    let totalExams = 0;
    let draftExams = 0;
    let scheduledExams = 0;
    let publishedExams = 0;
    for (const row of examStatusRows) {
        totalExams += row.count;
        if (row._id === "draft") {
            draftExams += row.count;
        } else if (row._id === "published") {
            publishedExams += row.count;
        } else {
            scheduledExams += row.count;
        }
    }
    const examStats = {
        total: totalExams,
        draft: draftExams,
        scheduled: scheduledExams,
        published: publishedExams,
        upcoming: upcomingExamsCount,
    };

    const recentStudents: AdminRecentStudentItem[] = recentStudentDocs.map(
        (doc) => ({
            id: doc._id.toString(),
            studentCode: String(doc.studentId ?? ""),
            name:
                doc.userId instanceof ObjectId
                    ? userNameMap.get(doc.userId.toString()) ?? "Student"
                    : "Student",
            className:
                doc.classId instanceof ObjectId
                    ? classNameMap.get(doc.classId.toString()) ?? null
                    : null,
            sectionName:
                doc.sectionId instanceof ObjectId
                    ? sectionNameMap.get(doc.sectionId.toString()) ?? null
                    : null,
            isActive: doc.isActive !== false,
            createdAt: toIsoString(doc.createdAt),
        })
    );

    const recentTeachers: AdminRecentTeacherItem[] = recentTeacherDocs.map(
        (doc) => ({
            id: doc._id.toString(),
            employeeId: String(doc.employeeId ?? ""),
            name:
                doc.userId instanceof ObjectId
                    ? userNameMap.get(doc.userId.toString()) ?? "Teacher"
                    : "Teacher",
            designation:
                typeof doc.designation === "string" && doc.designation.trim()
                    ? doc.designation
                    : null,
            isActive: doc.isActive !== false,
            createdAt: toIsoString(doc.createdAt),
        })
    );

    const recentSubmissions: AdminRecentSubmissionItem[] =
        recentSubmissionDocs.map((doc) => ({
            id: doc._id.toString(),
            homeworkTitle:
                doc.homeworkId instanceof ObjectId
                    ? homeworkTitleMap.get(doc.homeworkId.toString()) ?? "Homework"
                    : "Homework",
            studentName: resolveStudentName(doc.studentId),
            evaluationStatus:
                doc.evaluationStatus === "evaluated" ||
                doc.evaluationStatus === "returned"
                    ? doc.evaluationStatus
                    : "pending",
            marks: typeof doc.marks === "number" ? doc.marks : null,
            maxMarks: typeof doc.maxMarks === "number" ? doc.maxMarks : null,
            submittedAt: toIsoString(doc.submittedAt ?? doc.createdAt),
            evaluatedAt: doc.evaluatedAt ? toIsoString(doc.evaluatedAt) : null,
        }));

    const recentParentLinks: AdminRecentParentLinkItem[] =
        recentParentLinkDocs.map((doc) => {
            const parentDoc =
                doc.parentId instanceof ObjectId
                    ? parentDocMap.get(doc.parentId.toString())
                    : undefined;
            const parentName =
                parentDoc && parentDoc.userId instanceof ObjectId
                    ? userNameMap.get(parentDoc.userId.toString()) ?? "Parent"
                    : "Parent";
            return {
                id: doc._id.toString(),
                parentName,
                studentName: resolveStudentName(doc.studentId),
                relationship: String(doc.relationship ?? "guardian"),
                createdAt: toIsoString(doc.createdAt),
            };
        });

    // Same publish/expiry window as fetchPublishedNoticesForAudience and
    // the notices module: missing/null publishAt or expiryDate counts as
    // in-window; direct admin query keeps its existing sort/limit and
    // school-wide scope (no audience filter).
    const recentNoticeDocs = await getCollection(COLLECTIONS.NOTICES)
        .find({
            $and: [
                { status: "published" },
                {
                    $or: [
                        { publishAt: { $exists: false } },
                        { publishAt: null },
                        { publishAt: { $lte: endOfToday } },
                    ],
                },
                {
                    $or: [
                        { expiryDate: { $exists: false } },
                        { expiryDate: null },
                        { expiryDate: { $gte: startOfToday } },
                    ],
                },
            ],
        })
        .sort({ publishAt: -1, createdAt: -1 })
        .limit(5)
        .toArray();

    return {
        role: "admin",
        totalStudents: studentsStats.total,
        totalTeachers: teachersStats.total,
        totalParents: parentsStatsBase.total,
        totalClasses: classesStats.total,
        studentsStats,
        teachersStats,
        parentsStats: {
            ...parentsStatsBase,
            linksCount,
        },
        academicsStats: {
            classes: classesStats.total,
            activeClasses: classesStats.active,
            sections: sectionsStats.total,
            activeSections: sectionsStats.active,
            subjects: subjectsStats.total,
            activeSubjects: subjectsStats.active,
        },
        usersStats: {
            total: totalUsers,
            active: Math.max(0, totalUsers - inactiveUsers),
            inactive: inactiveUsers,
        },
        attendanceOverview: {
            summary: overallAttendance,
            percentage: computeAttendancePct(overallAttendance),
        },
        todayAttendance: {
            summary: todayAttendanceSummary,
            percentage: computeAttendancePct(todayAttendanceSummary),
        },
        classAttendance,
        recentAttendance,
        homeworkStats: {
            totalHomework,
            totalSubmissions,
            pendingEvaluation,
            evaluated,
            returned,
        },
        examStats,
        recentStudents,
        recentTeachers,
        recentDiaryEntries,
        recentHomework,
        recentSubmissions,
        recentParentLinks,
        recentActivities: mapActivities(recentActivityDocs),
        recentNotices: mapNotices(recentNoticeDocs),
    };
};

const createEmptyTeacherDashboard = (
    hasProfile: boolean = true,
    isActive: boolean = true
): TeacherDashboardData => ({
    role: "teacher",
    hasProfile,
    isActive,
    assignedClassesCount: 0,
    assignedSectionsCount: 0,
    assignedSubjectsCount: 0,
    totalStudents: 0,
    assignedClasses: [],
    assignedSubjects: [],
    teachingAssignments: [],
    students: [],
    attendanceSummary: { ...EMPTY_ATTENDANCE },
    todayAttendanceSummary: { ...EMPTY_ATTENDANCE },
    recentDiaryEntries: [],
    upcomingHomework: [],
    upcomingHomeworkCount: 0,
    upcomingExams: [],
    publishedActivities: [],
    recentNotices: [],
    todayTimetable: [],
});

const getTeacherDashboard = async (userId: string): Promise<TeacherDashboardData> => {
    const userObjectId = toObjectId(userId);
    if (!userObjectId) {
        throw new AppError("Invalid user ID format.", 400);
    }

    // Resolve teacher profile strictly from authenticated user's ID
    const teacherProfile = await getCollection(COLLECTIONS.TEACHERS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );

    if (!teacherProfile) {
        return createEmptyTeacherDashboard(false, false);
    }

    if (teacherProfile.isActive === false) {
        return createEmptyTeacherDashboard(true, false);
    }

    const assignments = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
        .find({ teacherId: teacherProfile._id })
        .toArray();

    if (assignments.length === 0) {
        return createEmptyTeacherDashboard(true, true);
    }

    const classIds = uniqueObjectIds(assignments.map((a) => a.classId));
    const sectionIds = uniqueObjectIds(assignments.map((a) => a.sectionId));
    const subjectIds = uniqueObjectIds(assignments.map((a) => a.subjectId));

    const classSectionPairMap = new Map<
        string,
        { classId: ObjectId; sectionId: ObjectId }
    >();
    const assignmentTriples: {
        classId: ObjectId;
        sectionId: ObjectId;
        subjectId: ObjectId;
    }[] = [];

    for (const assignment of assignments) {
        if (
            assignment.classId instanceof ObjectId &&
            assignment.sectionId instanceof ObjectId
        ) {
            const pairKey = `${assignment.classId.toString()}:${assignment.sectionId.toString()}`;
            if (!classSectionPairMap.has(pairKey)) {
                classSectionPairMap.set(pairKey, {
                    classId: assignment.classId,
                    sectionId: assignment.sectionId,
                });
            }
            if (assignment.subjectId instanceof ObjectId) {
                assignmentTriples.push({
                    classId: assignment.classId,
                    sectionId: assignment.sectionId,
                    subjectId: assignment.subjectId,
                });
            }
        }
    }

    const classSectionFilters = Array.from(classSectionPairMap.values());

    // Counts derive from distinct IDs in the validated pairs/triples only,
    // so malformed ObjectIds and duplicate assignment docs cannot inflate
    // them (raw assignment-wide ID lists are still used for name lookups).
    const assignedClassesCount = new Set(
        classSectionFilters.map((f) => f.classId.toString())
    ).size;
    const assignedSectionsCount = new Set(
        classSectionFilters.map((f) => f.sectionId.toString())
    ).size;
    const assignedSubjectsCount = new Set(
        assignmentTriples.map((t) => t.subjectId.toString())
    ).size;

    const { startOfToday, endOfToday } = getTodayRange();

    // Teacher exam visibility mirrors listExams in the exams module:
    // assigned class + exam includes the assigned subject + class-wide
    // (no section) or own section, built from the validated triples.
    // The dashboard additionally shows only upcoming scheduled/published
    // exams (drafts stay exclusive to the Exams page).
    const examScopeClauses: Filter<Document>[] = assignmentTriples.map(
        (t) => ({
            classId: t.classId,
            subjectIds: t.subjectId,
            $or: [
                { sectionId: { $exists: false } },
                { sectionId: null },
                { sectionId: t.sectionId },
            ],
        })
    );

    const [
        classMap,
        sectionMap,
        classActiveDocs,
        sectionActiveDocs,
        subjectDocs,
        studentDocs,
        attendanceSummary,
        todayAttendanceSummary,
        diaryDocs,
        homeworkDocs,
        upcomingHomeworkCount,
        totalStudentsCount,
        examDocs,
    ] = await Promise.all([
        fetchNameMap(COLLECTIONS.CLASSES, classIds),
        fetchNameMap(COLLECTIONS.SECTIONS, sectionIds),
        classIds.length > 0
            ? getCollection(COLLECTIONS.CLASSES)
                  .find(
                      { _id: { $in: classIds } },
                      { projection: { isActive: 1 } }
                  )
                  .toArray()
            : Promise.resolve([]),
        sectionIds.length > 0
            ? getCollection(COLLECTIONS.SECTIONS)
                  .find(
                      { _id: { $in: sectionIds } },
                      { projection: { isActive: 1 } }
                  )
                  .toArray()
            : Promise.resolve([]),
        subjectIds.length > 0
            ? getCollection(COLLECTIONS.SUBJECTS)
                  .find({ _id: { $in: subjectIds } })
                  .toArray()
            : Promise.resolve([]),
        classSectionFilters.length > 0
            ? getCollection(COLLECTIONS.STUDENTS)
                  .find({
                      $or: classSectionFilters,
                      isActive: { $ne: false },
                  })
                  .sort({ rollNumber: 1 })
                  .limit(10)
                  .toArray()
            : Promise.resolve([]),
        classSectionFilters.length > 0
            ? buildAttendanceSummary({ $or: classSectionFilters })
            : Promise.resolve({ ...EMPTY_ATTENDANCE }),
        classSectionFilters.length > 0
            ? buildAttendanceSummary({
                  $or: classSectionFilters,
                  date: { $gte: startOfToday, $lt: endOfToday },
              })
            : Promise.resolve({ ...EMPTY_ATTENDANCE }),
        assignmentTriples.length > 0
            ? getCollection(COLLECTIONS.DAILY_DIARIES)
                  .find({
                      teacherId: teacherProfile._id,
                      $or: assignmentTriples,
                  })
                  .sort({ date: -1, createdAt: -1 })
                  .limit(5)
                  .toArray()
            : Promise.resolve([]),
        assignmentTriples.length > 0
            ? getCollection(COLLECTIONS.HOMEWORK)
                  .find({
                      teacherId: teacherProfile._id,
                      $or: assignmentTriples,
                      dueDate: { $gte: startOfToday },
                  })
                  .sort({ dueDate: 1 })
                  .limit(5)
                  .toArray()
            : Promise.resolve([]),
        assignmentTriples.length > 0
            ? getCollection(COLLECTIONS.HOMEWORK).countDocuments({
                  teacherId: teacherProfile._id,
                  $or: assignmentTriples,
                  dueDate: { $gte: startOfToday },
              })
            : Promise.resolve(0),
        classSectionFilters.length > 0
            ? getCollection(COLLECTIONS.STUDENTS).countDocuments({
                  $or: classSectionFilters,
                  isActive: { $ne: false },
              })
            : Promise.resolve(0),
        examScopeClauses.length > 0
            ? getCollection(COLLECTIONS.EXAMS)
                  .find({
                      status: { $in: ["scheduled", "published"] },
                      endDate: { $gte: startOfToday },
                      $or: examScopeClauses,
                  })
                  .sort({ startDate: 1 })
                  .limit(5)
                  .toArray()
            : Promise.resolve([]),
    ]);

    const studentUserIds = uniqueObjectIds(studentDocs.map((s) => s.userId));
    const homeworkIds = homeworkDocs.map((hw) => hw._id);
    const examSubjectIds = uniqueObjectIds(
        examDocs.flatMap((d) =>
            Array.isArray(d.subjectIds) ? d.subjectIds : []
        )
    );

    const [
        studentUserMap,
        recentDiaryEntries,
        upcomingHomeworkBase,
        submissionCounts,
        publishedActivities,
        recentNotices,
        todayTimetable,
        examSubjectMap,
    ] = await Promise.all([
        fetchNameMap(COLLECTIONS.USERS, studentUserIds),
        enrichDiaries(diaryDocs),
        enrichHomework(homeworkDocs),
        homeworkIds.length > 0
            ? getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS)
                  .aggregate<{ _id: ObjectId; count: number }>([
                      { $match: { homeworkId: { $in: homeworkIds } } },
                      { $group: { _id: "$homeworkId", count: { $sum: 1 } } },
                  ])
                  .toArray()
            : Promise.resolve([]),
        fetchPublishedActivitiesForAudience(["all", "teachers"], classIds),
        fetchPublishedNoticesForAudience(["all", "teachers"], classIds),
        fetchTodayTimetable({ teacherId: teacherProfile._id }),
        fetchNameMap(COLLECTIONS.SUBJECTS, examSubjectIds),
    ]);

    const submissionCountMap = new Map<string, number>();
    for (const row of submissionCounts) {
        submissionCountMap.set(row._id.toString(), row.count);
    }

    // Retained-but-flagged convention (mirrors admin assignments): inactive
    // classes/sections/subjects stay visible in assignments and related
    // data, with activity flags so the UI can mark them. Missing docs or
    // missing fields default to active (`isActive !== false`).
    const inactiveClassIds = new Set(
        classActiveDocs
            .filter((d) => d.isActive === false)
            .map((d) => d._id.toString())
    );
    const inactiveSectionIds = new Set(
        sectionActiveDocs
            .filter((d) => d.isActive === false)
            .map((d) => d._id.toString())
    );

    const subjectMap = new Map<
        string,
        { name: string; code: string; isActive: boolean }
    >();
    const assignedSubjects: TeacherDashboardData["assignedSubjects"] = subjectDocs.map(
        (sub) => {
            const name = String(sub.name ?? "");
            const code = String(sub.code ?? "");
            subjectMap.set(sub._id.toString(), {
                name,
                code,
                isActive: sub.isActive !== false,
            });
            return {
                subjectId: sub._id.toString(),
                name,
                code,
            };
        }
    );

    const assignedClasses: TeacherDashboardData["assignedClasses"] =
        classSectionFilters.map(({ classId, sectionId }) => ({
            classId: classId.toString(),
            className: classMap.get(classId.toString()) ?? "Unknown Class",
            sectionId: sectionId.toString(),
            sectionName:
                sectionMap.get(sectionId.toString()) ?? "Unknown Section",
        }));

    const teachingAssignments: TeacherDashboardData["teachingAssignments"] =
        assignments.map((a) => {
            const cId = a.classId?.toString() ?? "";
            const sId = a.sectionId?.toString() ?? "";
            const subId = a.subjectId?.toString() ?? "";
            const subInfo = subjectMap.get(subId);
            return {
                id: a._id.toString(),
                classId: cId,
                className: classMap.get(cId) ?? "Unknown Class",
                sectionId: sId,
                sectionName: sectionMap.get(sId) ?? "Unknown Section",
                subjectId: subId,
                subjectName: subInfo?.name ?? "Unknown Subject",
                subjectCode: subInfo?.code ?? "",
                classIsActive: !inactiveClassIds.has(cId),
                sectionIsActive: !inactiveSectionIds.has(sId),
                subjectIsActive: subInfo?.isActive ?? true,
            };
        });

    const students: TeacherDashboardData["students"] = studentDocs.map((s) => ({
        studentId: s._id.toString(),
        studentCode: String(s.studentId ?? ""),
        name: s.userId
            ? studentUserMap.get(s.userId.toString()) ?? "Student"
            : "Student",
        rollNumber: typeof s.rollNumber === "number" ? s.rollNumber : 0,
        className: s.classId ? classMap.get(s.classId.toString()) ?? null : null,
        sectionName: s.sectionId
            ? sectionMap.get(s.sectionId.toString()) ?? null
            : null,
    }));

    const upcomingHomework = upcomingHomeworkBase.map((hw) => ({
        ...hw,
        submissionCount: submissionCountMap.get(hw.id) ?? 0,
    }));

    const upcomingExams: ExamItem[] = examDocs.map((doc) => ({
        id: doc._id.toString(),
        name: String(doc.name ?? ""),
        academicYear: String(doc.academicYear ?? ""),
        startDate: toIsoString(doc.startDate),
        endDate: toIsoString(doc.endDate),
        className:
            doc.classId instanceof ObjectId
                ? classMap.get(doc.classId.toString()) ?? null
                : null,
        sectionName:
            doc.sectionId instanceof ObjectId
                ? sectionMap.get(doc.sectionId.toString()) ?? null
                : null,
        subjectNames: (
            Array.isArray(doc.subjectIds) ? doc.subjectIds : []
        )
            .filter((id): id is ObjectId => id instanceof ObjectId)
            .map((id) => examSubjectMap.get(id.toString()))
            .filter((n): n is string => Boolean(n)),
    }));

    return {
        role: "teacher",
        hasProfile: true,
        isActive: true,
        assignedClassesCount,
        assignedSectionsCount,
        assignedSubjectsCount,
        totalStudents: totalStudentsCount,
        assignedClasses,
        assignedSubjects,
        teachingAssignments,
        students,
        attendanceSummary,
        todayAttendanceSummary,
        recentDiaryEntries,
        upcomingHomework,
        upcomingHomeworkCount,
        upcomingExams,
        publishedActivities,
        recentNotices,
        todayTimetable,
    };
};

const createEmptyStudentDashboard = (
    hasProfile: boolean,
    isActive: boolean
): StudentDashboardData => ({
    role: "student",
    hasProfile,
    isActive,
    profile: null,
    attendanceSummary: { ...EMPTY_ATTENDANCE },
    attendancePercentage: null,
    recentAttendance: [],
    homeworkStats: { pending: 0, submitted: 0, evaluated: 0, returned: 0 },
    homeworkItems: [],
    recentDiaryEntries: [],
    upcomingHomework: [],
    upcomingExams: [],
    subjects: [],
    publishedActivities: [],
    recentNotices: [],
    recentPublishedResults: [],
    todayTimetable: [],
});

const getStudentDashboard = async (userId: string): Promise<StudentDashboardData> => {
    const userObjectId = toObjectId(userId);
    if (!userObjectId) {
        throw new AppError("Invalid user ID format.", 400);
    }

    const student = await getCollection(COLLECTIONS.STUDENTS).findOne({
        userId: userObjectId,
    });

    if (!student) {
        return createEmptyStudentDashboard(false, false);
    }

    if (student.isActive === false) {
        return createEmptyStudentDashboard(true, false);
    }

    const { startOfToday } = getTodayRange();
    const todayKey = getDhakaDateKey();

    const hasClassId = student.classId instanceof ObjectId;
    const hasSectionId = student.sectionId instanceof ObjectId;

    // Diary, homework, timetable, and teacher-assignment records are
    // section-scoped, so they require both IDs. Exams may be class-wide
    // (no section), matching the student exam-list visibility rules.
    const classSectionFilter: Filter<Document> | null =
        hasClassId && hasSectionId
            ? { classId: student.classId, sectionId: student.sectionId }
            : null;

    const upcomingExamFilter: Filter<Document> | null = !hasClassId
        ? null
        : {
              status: { $in: ["scheduled", "published"] },
              classId: student.classId,
              $or: hasSectionId
                  ? [
                        { sectionId: { $exists: false } },
                        { sectionId: null },
                        { sectionId: student.sectionId },
                    ]
                  : [{ sectionId: { $exists: false } }, { sectionId: null }],
              endDate: { $gte: startOfToday },
          };

    const [
        userDoc,
        studentClassMap,
        studentSectionMap,
        attendanceSummary,
        recentAttendanceDocs,
        diaryDocs,
        allClassHomeworkDocs,
        studentSubmissionDocs,
        examDocs,
        classAssignments,
    ] = await Promise.all([
        getCollection(COLLECTIONS.USERS).findOne(
            { _id: userObjectId },
            { projection: { _id: 1, name: 1 } }
        ),
        student.classId instanceof ObjectId
            ? fetchNameMap(COLLECTIONS.CLASSES, [student.classId])
            : Promise.resolve(new Map<string, string>()),
        student.sectionId instanceof ObjectId
            ? fetchNameMap(COLLECTIONS.SECTIONS, [student.sectionId])
            : Promise.resolve(new Map<string, string>()),
        buildAttendanceSummary({ studentId: student._id }),
        getCollection(COLLECTIONS.ATTENDANCE)
            .find({ studentId: student._id })
            .sort({ date: -1, createdAt: -1 })
            .limit(7)
            .toArray(),
        classSectionFilter
            ? getCollection(COLLECTIONS.DAILY_DIARIES)
                  .find(classSectionFilter)
                  .sort({ date: -1, createdAt: -1 })
                  .limit(5)
                  .toArray()
            : Promise.resolve([]),
        classSectionFilter
            ? getCollection(COLLECTIONS.HOMEWORK)
                  .find(classSectionFilter)
                  .sort({ dueDate: -1 })
                  .toArray()
            : Promise.resolve([]),
        getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS)
            .find({ studentId: student._id })
            .toArray(),
        upcomingExamFilter
            ? getCollection(COLLECTIONS.EXAMS)
                  .find(upcomingExamFilter)
                  .sort({ startDate: 1 })
                  .limit(5)
                  .toArray()
            : Promise.resolve([]),
        classSectionFilter
            ? getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
                  .find(classSectionFilter)
                  .toArray()
            : Promise.resolve([]),
    ]);

    const submissionByHwId = new Map<string, Document>();
    for (const sub of studentSubmissionDocs) {
        if (sub.homeworkId instanceof ObjectId) {
            submissionByHwId.set(sub.homeworkId.toString(), sub);
        }
    }

    const homeworkStats: StudentHomeworkStats = {
        pending: 0,
        submitted: 0,
        evaluated: 0,
        returned: 0,
    };

    for (const hw of allClassHomeworkDocs) {
        const sub = submissionByHwId.get(hw._id.toString());
        if (!sub) {
            homeworkStats.pending += 1;
        } else {
            homeworkStats.submitted += 1;
            if (sub.evaluationStatus === "evaluated") {
                homeworkStats.evaluated += 1;
            } else if (sub.evaluationStatus === "returned") {
                homeworkStats.returned += 1;
            }
        }
    }

    const upcomingHwDocs = allClassHomeworkDocs
        .filter((hw) => hw.dueDate instanceof Date && hw.dueDate >= startOfToday)
        .sort((a, b) => (a.dueDate as Date).getTime() - (b.dueDate as Date).getTime())
        .slice(0, 5);

    const displayHwDocs = allClassHomeworkDocs.slice(0, 8);
    const hwSubjectIds = uniqueObjectIds(displayHwDocs.map((h) => h.subjectId));
    const examClassIds = uniqueObjectIds(examDocs.map((e) => e.classId));
    const assignedSubjectIds = uniqueObjectIds(
        classAssignments.map((a) => a.subjectId)
    );

    const [
        recentDiaryEntries,
        upcomingHomeworkRaw,
        hwSubjectMap,
        examClassMap,
        subjectDocs,
        publishedActivities,
        recentNotices,
        recentPublishedResults,
        todayTimetable,
    ] = await Promise.all([
        enrichDiaries(diaryDocs),
        enrichHomework(upcomingHwDocs),
        fetchNameMap(COLLECTIONS.SUBJECTS, hwSubjectIds),
        fetchNameMap(COLLECTIONS.CLASSES, examClassIds),
        assignedSubjectIds.length > 0
            ? getCollection(COLLECTIONS.SUBJECTS)
                  .find({ _id: { $in: assignedSubjectIds }, isActive: { $ne: false } })
                  .sort({ name: 1 })
                  .toArray()
            : Promise.resolve([]),
        fetchPublishedActivitiesForAudience(
            ["all", "students"],
            student.classId instanceof ObjectId ? [student.classId] : []
        ),
        fetchPublishedNoticesForAudience(
            ["all", "students"],
            student.classId instanceof ObjectId ? [student.classId] : []
        ),
        fetchRecentPublishedResultsForStudents([student]),
        classSectionFilter
            ? fetchTodayTimetable(classSectionFilter)
            : Promise.resolve([]),
    ]);

    const upcomingHomework: HomeworkItem[] = upcomingHomeworkRaw.map((hw) => ({
        ...hw,
        isSubmitted: submissionByHwId.has(hw.id),
    }));

    const studentClassName =
        student.classId instanceof ObjectId
            ? studentClassMap.get(student.classId.toString()) ?? null
            : null;
    const studentSectionName =
        student.sectionId instanceof ObjectId
            ? studentSectionMap.get(student.sectionId.toString()) ?? null
            : null;

    const homeworkItems: StudentHomeworkDashboardItem[] = displayHwDocs.map((hw) => {
        const sub = submissionByHwId.get(hw._id.toString());
        const dueDateKey =
            typeof hw.dueDateKey === "string"
                ? hw.dueDateKey
                : hw.dueDate instanceof Date
                  ? hw.dueDate.toISOString().slice(0, 10)
                  : todayKey;
        const marks = sub && typeof sub.marks === "number" ? sub.marks : null;
        const maxMarks =
            sub && typeof sub.maxMarks === "number" ? sub.maxMarks : null;
        const percentage =
            marks !== null && maxMarks !== null && maxMarks > 0
                ? Math.round((marks / maxMarks) * 1000) / 10
                : null;
        const evalStatus = sub
            ? sub.evaluationStatus === "evaluated" ||
              sub.evaluationStatus === "returned"
                ? sub.evaluationStatus
                : "pending"
            : null;

        return {
            id: hw._id.toString(),
            title: String(hw.title ?? ""),
            description: String(hw.description ?? ""),
            dueDate: toIsoString(hw.dueDate),
            dueDateKey,
            isOverdue: dueDateKey < todayKey,
            subjectName:
                hw.subjectId instanceof ObjectId
                    ? hwSubjectMap.get(hw.subjectId.toString()) ?? null
                    : null,
            className: studentClassName,
            sectionName: studentSectionName,
            isSubmitted: Boolean(sub),
            evaluationStatus: evalStatus,
            marks,
            maxMarks,
            percentage,
            feedback:
                sub && typeof sub.feedback === "string" && sub.feedback
                    ? sub.feedback
                    : null,
        };
    });

    const recentAttendance: StudentAttendanceItem[] = recentAttendanceDocs.map(
        (doc) => ({
            id: doc._id.toString(),
            date: toIsoString(doc.date),
            status:
                doc.status === "absent" ||
                doc.status === "late" ||
                doc.status === "excused"
                    ? doc.status
                    : "present",
            remarks:
                typeof doc.remarks === "string" && doc.remarks.trim()
                    ? doc.remarks
                    : null,
        })
    );

    const attendancePercentage =
        attendanceSummary.total > 0
            ? Math.round(
                  ((attendanceSummary.present + attendanceSummary.late) /
                      attendanceSummary.total) *
                      100
              )
            : null;

    const upcomingExams: ExamItem[] = examDocs.map((doc) => ({
        id: doc._id.toString(),
        name: String(doc.name ?? ""),
        academicYear: String(doc.academicYear ?? ""),
        startDate: toIsoString(doc.startDate),
        endDate: toIsoString(doc.endDate),
        className: doc.classId ? examClassMap.get(doc.classId.toString()) ?? null : null,
    }));

    const subjects: AssignedSubjectItem[] = subjectDocs.map((s) => ({
        subjectId: s._id.toString(),
        name: String(s.name ?? ""),
        code: String(s.code ?? ""),
    }));

    return {
        role: "student",
        hasProfile: true,
        isActive: true,
        profile: {
            studentId: student._id.toString(),
            studentCode: String(student.studentId ?? ""),
            name: String(userDoc?.name ?? "Student"),
            rollNumber:
                typeof student.rollNumber === "number" ? student.rollNumber : 0,
            className: studentClassName,
            sectionName: studentSectionName,
        },
        attendanceSummary,
        attendancePercentage,
        recentAttendance,
        homeworkStats,
        homeworkItems,
        recentDiaryEntries,
        upcomingHomework,
        upcomingExams,
        subjects,
        publishedActivities,
        recentNotices,
        recentPublishedResults,
        todayTimetable,
    };
};

const createEmptyParentDashboard = (
    hasProfile: boolean,
    isActive: boolean
): ParentDashboardData => ({
    role: "parent",
    hasProfile,
    isActive,
    selectedStudentId: null,
    inactiveLinkedCount: 0,
    linkedChildren: [],
    attendanceSummary: { ...EMPTY_ATTENDANCE },
    recentDiaryEntries: [],
    upcomingHomework: [],
    upcomingExams: [],
    publishedActivities: [],
    recentNotices: [],
    recentPublishedResults: [],
    todayTimetable: [],
});

const getParentDashboard = async (
    userId: string,
    selectedStudentId?: string
): Promise<ParentDashboardData> => {
    const userObjectId = toObjectId(userId);
    if (!userObjectId) {
        throw new AppError("Invalid user ID format.", 400);
    }

    // Derive the parent profile strictly from the authenticated user's ID
    const parentProfile = await getCollection(COLLECTIONS.PARENTS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );

    if (!parentProfile) {
        return createEmptyParentDashboard(false, false);
    }

    if (parentProfile.isActive === false) {
        return createEmptyParentDashboard(true, false);
    }

    // Active parents without any active linked children still receive
    // general-audience ("all"/"parents") notices and activities,
    // matching the notices/activities list visibility rules. No
    // class-targeted items are included (empty class list).
    const fetchGeneralAudienceItems = async () => {
        const [publishedActivities, recentNotices] = await Promise.all([
            fetchPublishedActivitiesForAudience(["all", "parents"], []),
            fetchPublishedNoticesForAudience(["all", "parents"], []),
        ]);
        return { publishedActivities, recentNotices };
    };

    // Strictly query only children linked to this authenticated parent profile
    const parentLinks = await getCollection(COLLECTIONS.PARENT_STUDENTS)
        .find({ parentId: parentProfile._id })
        .toArray();

    const linkedStudentIds = uniqueObjectIds(parentLinks.map((link) => link.studentId));
    if (linkedStudentIds.length === 0) {
        return {
            ...createEmptyParentDashboard(true, true),
            ...(await fetchGeneralAudienceItems()),
        };
    }

    const students = await getCollection(COLLECTIONS.STUDENTS)
        .find({ _id: { $in: linkedStudentIds }, isActive: { $ne: false } })
        .toArray();

    const inactiveLinkedCount = Math.max(0, linkedStudentIds.length - students.length);

    if (students.length === 0) {
        return {
            ...createEmptyParentDashboard(true, true),
            inactiveLinkedCount,
            ...(await fetchGeneralAudienceItems()),
        };
    }

    const linkByStudentId = new Map<string, Document>();
    for (const link of parentLinks) {
        if (link.studentId instanceof ObjectId) {
            linkByStudentId.set(link.studentId.toString(), link);
        }
    }

    let targetStudents = students;
    let resolvedSelectedStudentId: string | null = null;

    if (selectedStudentId) {
        const selectedObjectId = toObjectId(selectedStudentId);
        if (!selectedObjectId) {
            throw new AppError("Invalid student ID format.", 400);
        }

        const matchedStudent = students.find((s) =>
            s._id.equals(selectedObjectId)
        );
        if (!matchedStudent) {
            throw new AppError(
                "You do not have access to this student's dashboard data.",
                403
            );
        }

        targetStudents = [matchedStudent];
        resolvedSelectedStudentId = matchedStudent._id.toString();
    }

    const targetStudentIds = targetStudents.map((s) => s._id);

    const allChildUserIds = uniqueObjectIds(students.map((s) => s.userId));
    const allClassIds = uniqueObjectIds(students.map((s) => s.classId));
    const allSectionIds = uniqueObjectIds(students.map((s) => s.sectionId));

    // Group targeted children by class+section. Diary, homework, and
    // timetable records are class+section scoped, so limits are applied
    // per group (per child when sections differ) before merging, and
    // each group's children are recorded for entry attribution.
    // Siblings sharing a class+section share one group and its entries.
    const targetGroupMap = new Map<
        string,
        { children: Document[]; filter: Filter<Document> }
    >();
    for (const child of targetStudents) {
        if (!child.classId || !child.sectionId) {
            continue;
        }
        const key = `${child.classId.toString()}:${child.sectionId.toString()}`;
        const existingGroup = targetGroupMap.get(key);
        if (existingGroup) {
            existingGroup.children.push(child);
        } else {
            targetGroupMap.set(key, {
                children: [child],
                filter: {
                    classId: child.classId,
                    sectionId: child.sectionId,
                },
            });
        }
    }
    const targetGroups = [...targetGroupMap.values()];

    const { startOfToday } = getTodayRange();

    // Mirror the exam-list/student-dashboard visibility rules per child:
    // scheduled/published only, class match, class-wide (no section) or
    // own-section exams, and not yet ended. Children without a valid
    // ObjectId classId contribute no exams.
    const examFiltersByChild = targetStudents
        .filter((child) => child.classId instanceof ObjectId)
        .map((child) => ({
            child,
            filter: {
                status: { $in: ["scheduled", "published"] },
                classId: child.classId,
                $or:
                    child.sectionId instanceof ObjectId
                        ? [
                              { sectionId: { $exists: false } },
                              { sectionId: null },
                              { sectionId: child.sectionId },
                          ]
                        : [
                              { sectionId: { $exists: false } },
                              { sectionId: null },
                          ],
                endDate: { $gte: startOfToday },
            } as Filter<Document>,
        }));

    const [
        userMap,
        classMap,
        sectionMap,
        attendanceSummary,
        diaryDocsByGroup,
        homeworkDocsByGroup,
        examDocsByChild,
    ] = await Promise.all([
            fetchNameMap(COLLECTIONS.USERS, allChildUserIds),
            fetchNameMap(COLLECTIONS.CLASSES, allClassIds),
            fetchNameMap(COLLECTIONS.SECTIONS, allSectionIds),
            buildAttendanceSummary({ studentId: { $in: targetStudentIds } }),
            targetGroups.length > 0
                ? Promise.all(
                      targetGroups.map((group) =>
                          getCollection(COLLECTIONS.DAILY_DIARIES)
                              .find(group.filter)
                              .sort({ date: -1, createdAt: -1 })
                              .limit(5)
                              .toArray()
                      )
                  )
                : Promise.resolve([]),
            targetGroups.length > 0
                ? Promise.all(
                      targetGroups.map((group) =>
                          getCollection(COLLECTIONS.HOMEWORK)
                              .find({
                                  ...group.filter,
                                  dueDate: { $gte: startOfToday },
                              })
                              .sort({ dueDate: 1 })
                              .limit(5)
                              .toArray()
                      )
                  )
                : Promise.resolve([]),
            examFiltersByChild.length > 0
                ? Promise.all(
                      examFiltersByChild.map(({ filter }) =>
                          getCollection(COLLECTIONS.EXAMS)
                              .find(filter)
                              .sort({ startDate: 1 })
                              .limit(5)
                              .toArray()
                      )
                  )
                : Promise.resolve([]),
        ]);

    const childNameOf = (child: Document): string =>
        child.userId
            ? userMap.get(child.userId.toString()) ?? "Student"
            : "Student";

    const buildChildAttribution = (perGroupIds: string[][]) => {
        const attribution = new Map<string, string[]>();
        targetGroups.forEach((group, groupIndex) => {
            const names = group.children.map(childNameOf);
            for (const id of perGroupIds[groupIndex] ?? []) {
                const existing = attribution.get(id) ?? [];
                for (const name of names) {
                    if (!existing.includes(name)) {
                        existing.push(name);
                    }
                }
                attribution.set(id, existing);
            }
        });
        return attribution;
    };

    const docTimeValue = (value: unknown): number => {
        if (value instanceof Date) {
            return value.getTime();
        }
        if (typeof value === "string") {
            const parsed = Date.parse(value);
            return Number.isNaN(parsed) ? 0 : parsed;
        }
        return typeof value === "number" ? value : 0;
    };

    const mergeDocsByGroup = (perGroup: Document[][]): Document[] => {
        const byId = new Map<string, Document>();
        for (const docs of perGroup) {
            for (const doc of docs) {
                byId.set(doc._id.toString(), doc);
            }
        }
        return [...byId.values()];
    };

    const diaryAttribution = buildChildAttribution(
        diaryDocsByGroup.map((docs) => docs.map((d) => d._id.toString()))
    );
    const homeworkAttribution = buildChildAttribution(
        homeworkDocsByGroup.map((docs) => docs.map((d) => d._id.toString()))
    );

    const diaryDocs = mergeDocsByGroup(diaryDocsByGroup);
    diaryDocs.sort(
        (a, b) =>
            docTimeValue(b.date) - docTimeValue(a.date) ||
            docTimeValue(b.createdAt) - docTimeValue(a.createdAt)
    );

    const homeworkDocs = mergeDocsByGroup(homeworkDocsByGroup);
    homeworkDocs.sort(
        (a, b) => docTimeValue(a.dueDate) - docTimeValue(b.dueDate)
    );

    const examAttribution = new Map<string, string[]>();
    examFiltersByChild.forEach(({ child }, childIndex) => {
        const name = childNameOf(child);
        for (const doc of examDocsByChild[childIndex] ?? []) {
            const id = doc._id.toString();
            const existing = examAttribution.get(id) ?? [];
            if (!existing.includes(name)) {
                existing.push(name);
            }
            examAttribution.set(id, existing);
        }
    });

    const examDocs = mergeDocsByGroup(examDocsByChild);
    examDocs.sort(
        (a, b) => docTimeValue(a.startDate) - docTimeValue(b.startDate)
    );

    const examSubjectIds = uniqueObjectIds(
        examDocs.flatMap((doc) =>
            Array.isArray(doc.subjectIds) ? doc.subjectIds : []
        )
    );
    const examSubjectMap =
        examSubjectIds.length > 0
            ? await fetchNameMap(COLLECTIONS.SUBJECTS, examSubjectIds)
            : new Map<string, string>();

    const upcomingExams: ExamItem[] = examDocs.map((doc) => ({
        id: doc._id.toString(),
        name: String(doc.name ?? ""),
        academicYear: String(doc.academicYear ?? ""),
        startDate: toIsoString(doc.startDate),
        endDate: toIsoString(doc.endDate),
        className:
            doc.classId instanceof ObjectId
                ? classMap.get(doc.classId.toString()) ?? null
                : null,
        sectionName:
            doc.sectionId instanceof ObjectId
                ? sectionMap.get(doc.sectionId.toString()) ?? null
                : null,
        subjectNames: Array.isArray(doc.subjectIds)
            ? doc.subjectIds
                  .filter(
                      (sid): sid is ObjectId => sid instanceof ObjectId
                  )
                  .map((sid) => examSubjectMap.get(sid.toString()))
                  .filter((name): name is string => Boolean(name))
            : [],
        childNames: examAttribution.get(doc._id.toString()) ?? [],
    }));

    const homeworkIds = homeworkDocs.map((hw) => hw._id);
    const submissions =
        homeworkIds.length > 0
            ? await getCollection(COLLECTIONS.HOMEWORK_SUBMISSIONS)
                  .find({
                      homeworkId: { $in: homeworkIds },
                      studentId: { $in: targetStudentIds },
                  })
                  .toArray()
            : [];
    const submissionByHwAndStudentId = new Map<string, Document>();
    for (const sub of submissions) {
        if (
            sub.homeworkId instanceof ObjectId &&
            sub.studentId instanceof ObjectId
        ) {
            submissionByHwAndStudentId.set(
                `${sub.homeworkId.toString()}:${sub.studentId.toString()}`,
                sub
            );
        }
    }
    const homeworkDocById = new Map<string, Document>(
        homeworkDocs.map((hw) => [hw._id.toString(), hw])
    );

    const targetClassIds = uniqueObjectIds(targetStudents.map((s) => s.classId));
    const [
        recentDiaryEntries,
        upcomingHomeworkBase,
        publishedActivities,
        recentNotices,
        recentPublishedResults,
        todayTimetableByGroup,
    ] = await Promise.all([
        enrichDiaries(diaryDocs),
        enrichHomework(homeworkDocs),
        fetchPublishedActivitiesForAudience(["all", "parents"], targetClassIds),
        fetchPublishedNoticesForAudience(["all", "parents"], targetClassIds),
        fetchRecentPublishedResultsForStudents(targetStudents),
        targetGroups.length > 0
            ? Promise.all(
                  targetGroups.map((group) => fetchTodayTimetable(group.filter))
              )
            : Promise.resolve([]),
    ]);

    const attributedDiaryEntries = recentDiaryEntries.map((entry) => ({
        ...entry,
        childNames: diaryAttribution.get(entry.id) ?? [],
    }));

    const timetableAttribution = buildChildAttribution(
        todayTimetableByGroup.map((items) => items.map((item) => item.id))
    );
    const timetableById = new Map<string, DashboardTimetableItem>();
    for (const items of todayTimetableByGroup) {
        for (const item of items) {
            if (!timetableById.has(item.id)) {
                timetableById.set(item.id, item);
            }
        }
    }
    const todayTimetable = [...timetableById.values()]
        .sort(
            (a, b) =>
                a.startTime.localeCompare(b.startTime) ||
                a.endTime.localeCompare(b.endTime)
        )
        .map((item) => ({
            ...item,
            childNames: timetableAttribution.get(item.id) ?? [],
        }));

    const upcomingHomework = upcomingHomeworkBase.map((hw) => {
        const rawDoc = homeworkDocById.get(hw.id);
        const matchingChildren =
            rawDoc &&
            rawDoc.classId instanceof ObjectId &&
            rawDoc.sectionId instanceof ObjectId
                ? targetStudents.filter(
                      (child) =>
                          child.classId instanceof ObjectId &&
                          child.sectionId instanceof ObjectId &&
                          rawDoc.classId.equals(child.classId) &&
                          rawDoc.sectionId.equals(child.sectionId)
                  )
                : [];

        const childSubmissions: ChildHomeworkStatus[] = matchingChildren.map(
            (child) => {
                const sub = submissionByHwAndStudentId.get(
                    `${hw.id}:${child._id.toString()}`
                );
                const marks =
                    sub && typeof sub.marks === "number" ? sub.marks : null;
                const maxMarks =
                    sub && typeof sub.maxMarks === "number"
                        ? sub.maxMarks
                        : null;
                return {
                    studentId: child._id.toString(),
                    studentName: child.userId
                        ? userMap.get(child.userId.toString()) ?? "Student"
                        : "Student",
                    studentCode: String(child.studentId ?? ""),
                    isSubmitted: Boolean(sub),
                    submittedAt:
                        sub && sub.submittedAt
                            ? toIsoString(sub.submittedAt)
                            : null,
                    evaluationStatus: sub
                        ? sub.evaluationStatus === "evaluated" ||
                          sub.evaluationStatus === "returned"
                            ? sub.evaluationStatus
                            : "pending"
                        : null,
                    marks,
                    maxMarks,
                    percentage:
                        marks !== null && maxMarks !== null && maxMarks > 0
                            ? Math.round((marks / maxMarks) * 1000) / 10
                            : null,
                    feedback:
                        sub &&
                        typeof sub.feedback === "string" &&
                        sub.feedback
                            ? sub.feedback
                            : null,
                    evaluatedAt:
                        sub && sub.evaluatedAt
                            ? toIsoString(sub.evaluatedAt)
                            : null,
                };
            }
        );

        return {
            ...hw,
            isSubmitted:
                childSubmissions.length > 0 &&
                childSubmissions.every((cs) => cs.isSubmitted),
            childSubmissions,
            childNames: homeworkAttribution.get(hw.id) ?? [],
        };
    });

    const linkedChildren = students.map((student) => {
        const link = linkByStudentId.get(student._id.toString());
        return {
            studentId: student._id.toString(),
            studentCode: String(student.studentId ?? ""),
            name: student.userId
                ? userMap.get(student.userId.toString()) ?? "Student"
                : "Student",
            className: student.classId
                ? classMap.get(student.classId.toString()) ?? null
                : null,
            sectionName: student.sectionId
                ? sectionMap.get(student.sectionId.toString()) ?? null
                : null,
            rollNumber: typeof student.rollNumber === "number" ? student.rollNumber : 0,
            relationship:
                typeof link?.relationship === "string"
                    ? link.relationship
                    : undefined,
            isPrimary: link?.isPrimary === true,
            isEmergencyContact: link?.isEmergencyContact === true,
        };
    });

    return {
        role: "parent",
        hasProfile: true,
        isActive: true,
        selectedStudentId: resolvedSelectedStudentId,
        inactiveLinkedCount,
        linkedChildren,
        attendanceSummary,
        recentDiaryEntries: attributedDiaryEntries,
        upcomingHomework,
        upcomingExams,
        publishedActivities,
        recentNotices,
        recentPublishedResults,
        todayTimetable,
    };
};

const getActivityCoordinatorDashboard = async (
    userId: string
): Promise<ActivityCoordinatorDashboardData> => {
    const userObjectId = toObjectId(userId);
    if (!userObjectId) {
        throw new AppError("Invalid user ID format.", 400);
    }

    const { startOfToday, endOfToday } = getTodayRange();
    const activitiesCol = getCollection(COLLECTIONS.ACTIVITIES);
    const participantsCol = getCollection(COLLECTIONS.ACTIVITY_PARTICIPANTS);
    // Canonical coordinator ownership (mirrors
    // getActivityCoordinatorOwnerFilter in activities.service.ts):
    // `createdBy` is the owner when present; `coordinatorId` is only a
    // fallback when `createdBy` is missing/null. Deliberately does not
    // grant access to both users when legacy fields differ.
    const ownerFilter: Filter<Document> = {
        $or: [
            { createdBy: userObjectId },
            { createdBy: null, coordinatorId: userObjectId },
        ],
    };

    const [
        totalActivities,
        draftActivities,
        publishedDocs,
        completedStatusCount,
        cancelledActivitiesCount,
        unknownStatusActivitiesCount,
        participantStatusRows,
        recentDocs,
    ] = await Promise.all([
        activitiesCol.countDocuments(ownerFilter),
        activitiesCol.countDocuments({ ...ownerFilter, status: "draft" }),
        activitiesCol
            .find({ ...ownerFilter, status: "published" })
            .sort({ date: 1, startTime: 1 })
            .toArray(),
        activitiesCol.countDocuments({ ...ownerFilter, status: "completed" }),
        activitiesCol.countDocuments({ ...ownerFilter, status: "cancelled" }),
        activitiesCol.countDocuments({
            ...ownerFilter,
            status: { $nin: [...ACTIVITY_STATUSES] },
        }),
        // Aggregate participation records directly on the database side from
        // `ownerFilter` via $lookup + inner $group so we never load all owned
        // activity IDs into Node memory or hit BSON array size limits.
        // Counts participation records (one per student-activity registration),
        // excluding cancelled and unknown statuses.
        activitiesCol
            .aggregate<{ _id: string; count: number }>([
                { $match: ownerFilter },
                { $project: { _id: 1 } },
                {
                    $lookup: {
                        from: COLLECTIONS.ACTIVITY_PARTICIPANTS,
                        let: { actId: "$_id" },
                        pipeline: [
                            {
                                $match: {
                                    $expr: { $eq: ["$activityId", "$$actId"] },
                                    status: {
                                        $in: [
                                            "registered",
                                            "attended",
                                            "absent",
                                        ],
                                    },
                                },
                            },
                            {
                                $group: {
                                    _id: "$status",
                                    count: { $sum: 1 },
                                },
                            },
                        ],
                        as: "participantCounts",
                    },
                },
                { $unwind: "$participantCounts" },
                {
                    $group: {
                        _id: "$participantCounts._id",
                        count: { $sum: "$participantCounts.count" },
                    },
                },
            ])
            .toArray(),
        activitiesCol
            .find(ownerFilter)
            .sort({ createdAt: -1, _id: -1 })
            .limit(5)
            .toArray(),
    ]);

    const { dateKey: nowDateKey, minutes: nowMinutes } = getDhakaDateTimeNow();
    const publishedActivities = publishedDocs.length;
    let upcomingActivitiesCount = 0;
    let ongoingActivitiesCount = 0;
    let pastPublishedCount = 0;
    const scheduleCandidates: {
        doc: Document;
        classification: ActivityTimeClassification;
    }[] = [];

    for (const doc of publishedDocs) {
        const classification = classifyPublishedActivityByDhakaTime(
            doc,
            nowDateKey,
            nowMinutes
        );
        if (classification === "upcoming") {
            upcomingActivitiesCount += 1;
            if (scheduleCandidates.length < 5) {
                scheduleCandidates.push({ doc, classification });
            }
        } else if (classification === "ongoing") {
            ongoingActivitiesCount += 1;
            if (scheduleCandidates.length < 5) {
                scheduleCandidates.push({ doc, classification });
            }
        } else {
            pastPublishedCount += 1;
        }
    }

    let registeredParticipantsCount = 0;
    let attendedParticipantsCount = 0;
    let absentParticipantsCount = 0;
    for (const row of participantStatusRows) {
        if (row._id === "registered") {
            registeredParticipantsCount = row.count;
        } else if (row._id === "attended") {
            attendedParticipantsCount = row.count;
        } else if (row._id === "absent") {
            absentParticipantsCount = row.count;
        }
    }

    // Mirror the Notices module's coordinator rule (createdBy ownership)
    // plus the shared publish/expiry visibility window. Missing/null
    // publishAt or expiryDate counts as in-window.
    const ownedNoticeDocs = await getCollection(COLLECTIONS.NOTICES)
        .find({
            $and: [
                { createdBy: userObjectId },
                { status: "published" },
                {
                    $or: [
                        { publishAt: { $exists: false } },
                        { publishAt: null },
                        { publishAt: { $lte: endOfToday } },
                    ],
                },
                {
                    $or: [
                        { expiryDate: { $exists: false } },
                        { expiryDate: null },
                        { expiryDate: { $gte: startOfToday } },
                    ],
                },
            ],
        })
        .sort({ publishAt: -1, createdAt: -1 })
        .limit(5)
        .toArray();

    return {
        role: "activityCoordinator",
        totalActivities,
        draftActivities,
        publishedActivities,
        upcomingActivitiesCount,
        ongoingActivitiesCount,
        // Status buckets partition totalActivities exactly:
        // draft + published + completed + cancelled + unknownStatus.
        // past/ongoing/upcoming are derived date subsets of the stored
        // published bucket (past + ongoing + upcoming = published) and
        // are not added into completed.
        completedActivitiesCount: completedStatusCount,
        cancelledActivitiesCount,
        pastPublishedActivitiesCount: pastPublishedCount,
        unknownStatusActivitiesCount,
        registeredParticipantsCount,
        attendedParticipantsCount,
        absentParticipantsCount,
        recentlyCreatedActivities: mapActivities(recentDocs),
        upcomingActivities: mapActivities(
            scheduleCandidates.map((item) => item.doc)
        ).map((item, idx) => ({
            ...item,
            timeClassification: scheduleCandidates[idx].classification,
        })),
        recentNotices: mapNotices(ownedNoticeDocs),
    };
};

export const getDashboardDataForUser = async (
    user: AuthenticatedUser,
    selectedStudentId?: string
): Promise<DashboardData> => {
    switch (user.role) {
        case "admin":
            return getAdminDashboard();
        case "teacher":
            return getTeacherDashboard(user.id);
        case "student":
            return getStudentDashboard(user.id);
        case "parent":
            return getParentDashboard(user.id, selectedStudentId);
        case "activityCoordinator":
            return getActivityCoordinatorDashboard(user.id);
        default:
            throw new AppError("Unsupported user role.", 403);
    }
};
