import { ObjectId, type Document, type Filter } from "mongodb";

import { COLLECTIONS } from "../../config/collections.js";
import { getCollection } from "../../config/database.js";
import AppError from "../../utils/app-error.js";
import type {
    AcademicExamBreakdownRow,
    AcademicPerformanceReportResult,
    AcademicStudentResultRow,
    AttendanceReportResult,
    AttendanceReportStudentRow,
    ReportFormOptions,
    StudentOverviewReportResult,
} from "./reports.types.js";
import type {
    AcademicReportQuery,
    AttendanceReportQuery,
} from "./reports.validation.js";

const toObjectId = (id: string, label: string): ObjectId => {
    if (!ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, 400);
    }
    return new ObjectId(id);
};

const toDateFromKey = (dateKey: string): Date => {
    return new Date(`${dateKey}T00:00:00.000Z`);
};

const calcAttendancePct = (
    present: number,
    late: number,
    total: number
): number => {
    if (total <= 0) return 0;
    return Math.round(((present + late) / total) * 100);
};

export const getReportFormOptions = async (): Promise<ReportFormOptions> => {
    const [classDocs, sectionDocs, examDocs] = await Promise.all([
        getCollection(COLLECTIONS.CLASSES)
            .find(
                { isActive: { $ne: false } },
                { projection: { _id: 1, name: 1, academicYear: 1 } }
            )
            .sort({ academicYear: -1, name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.SECTIONS)
            .find(
                { isActive: { $ne: false } },
                { projection: { _id: 1, classId: 1, name: 1 } }
            )
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.EXAMS)
            .find(
                {},
                {
                    projection: {
                        _id: 1,
                        name: 1,
                        classId: 1,
                        sectionId: 1,
                        academicYear: 1,
                        status: 1,
                    },
                }
            )
            .sort({ startDate: -1, createdAt: -1 })
            .toArray(),
    ]);

    return {
        classes: classDocs.map((c) => ({
            id: c._id.toString(),
            name: String(c.name ?? ""),
            academicYear: String(c.academicYear ?? ""),
        })),
        sections: sectionDocs.map((s) => ({
            id: s._id.toString(),
            classId: s.classId instanceof ObjectId ? s.classId.toString() : "",
            name: String(s.name ?? ""),
        })),
        exams: examDocs.map((e) => ({
            id: e._id.toString(),
            name: String(e.name ?? ""),
            classId: e.classId instanceof ObjectId ? e.classId.toString() : "",
            sectionId:
                e.sectionId instanceof ObjectId ? e.sectionId.toString() : null,
            academicYear: String(e.academicYear ?? ""),
            status: String(e.status ?? "draft"),
        })),
    };
};

export const getAttendanceReport = async (
    query: AttendanceReportQuery
): Promise<AttendanceReportResult> => {
    const matchFilter: Filter<Document> = {};

    if (query.classId) {
        matchFilter.classId = toObjectId(query.classId, "classId");
    }
    if (query.sectionId) {
        matchFilter.sectionId = toObjectId(query.sectionId, "sectionId");
    }
    if (query.startDate || query.endDate) {
        const range: Record<string, Date> = {};
        if (query.startDate) {
            range.$gte = toDateFromKey(query.startDate);
        }
        if (query.endDate) {
            const end = toDateFromKey(query.endDate);
            end.setUTCDate(end.getUTCDate() + 1);
            range.$lt = end;
        }
        matchFilter.date = range;
    }

    const rows = await getCollection(COLLECTIONS.ATTENDANCE)
        .aggregate<{
            _id: ObjectId;
            present: number;
            absent: number;
            late: number;
            excused: number;
            studentCode: string;
            studentName: string;
            rollNumber: number;
            className: string | null;
            sectionName: string | null;
        }>([
            { $match: matchFilter },
            {
                $group: {
                    _id: "$studentId",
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
                },
            },
            {
                $lookup: {
                    from: COLLECTIONS.STUDENTS,
                    localField: "_id",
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
            {
                $project: {
                    _id: 1,
                    present: 1,
                    absent: 1,
                    late: 1,
                    excused: 1,
                    studentCode: { $ifNull: ["$studentDoc.studentId", ""] },
                    studentName: {
                        $ifNull: ["$studentUser.name", "Unknown Student"],
                    },
                    rollNumber: { $ifNull: ["$studentDoc.rollNumber", 0] },
                    className: { $ifNull: ["$classDoc.name", null] },
                    sectionName: { $ifNull: ["$sectionDoc.name", null] },
                },
            },
            { $sort: { className: 1, sectionName: 1, rollNumber: 1 } },
        ])
        .toArray();

    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    let totalExcused = 0;

    const students: AttendanceReportStudentRow[] = rows.map((row) => {
        totalPresent += row.present;
        totalAbsent += row.absent;
        totalLate += row.late;
        totalExcused += row.excused;

        const total = row.present + row.absent + row.late + row.excused;
        return {
            studentId: row._id.toString(),
            studentCode: String(row.studentCode ?? ""),
            studentName: String(row.studentName ?? "Unknown Student"),
            rollNumber:
                typeof row.rollNumber === "number" ? row.rollNumber : 0,
            className: typeof row.className === "string" ? row.className : null,
            sectionName:
                typeof row.sectionName === "string" ? row.sectionName : null,
            present: row.present,
            absent: row.absent,
            late: row.late,
            excused: row.excused,
            total,
            attendancePercentage: calcAttendancePct(
                row.present,
                row.late,
                total
            ),
        };
    });

    const totalRecords =
        totalPresent + totalAbsent + totalLate + totalExcused;

    return {
        summary: {
            totalStudents: students.length,
            totalRecords,
            present: totalPresent,
            absent: totalAbsent,
            late: totalLate,
            excused: totalExcused,
            attendancePercentage: calcAttendancePct(
                totalPresent,
                totalLate,
                totalRecords
            ),
        },
        students,
    };
};

export const getAcademicPerformanceReport = async (
    query: AcademicReportQuery
): Promise<AcademicPerformanceReportResult> => {
    const pipeline: Document[] = [];

    if (query.examId) {
        pipeline.push({
            $match: { examId: toObjectId(query.examId, "examId") },
        });
    }

    pipeline.push(
        {
            $lookup: {
                from: COLLECTIONS.EXAMS,
                localField: "examId",
                foreignField: "_id",
                pipeline: [
                    { $project: { _id: 1, name: 1, classId: 1 } },
                ],
                as: "examDoc",
            },
        },
        { $unwind: { path: "$examDoc", preserveNullAndEmptyArrays: false } },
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
        { $unwind: { path: "$studentDoc", preserveNullAndEmptyArrays: false } }
    );

    const postMatch: Filter<Document> = {};
    if (query.classId) {
        postMatch["studentDoc.classId"] = toObjectId(query.classId, "classId");
    }
    if (query.sectionId) {
        postMatch["studentDoc.sectionId"] = toObjectId(
            query.sectionId,
            "sectionId"
        );
    }
    if (Object.keys(postMatch).length > 0) {
        pipeline.push({ $match: postMatch });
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
                from: COLLECTIONS.SUBJECTS,
                localField: "subjectId",
                foreignField: "_id",
                pipeline: [{ $project: { _id: 1, name: 1 } }],
                as: "subjectDoc",
            },
        },
        { $unwind: { path: "$subjectDoc", preserveNullAndEmptyArrays: true } },
        {
            $sort: {
                "examDoc.name": 1,
                "classDoc.name": 1,
                "sectionDoc.name": 1,
                "studentDoc.rollNumber": 1,
            },
        }
    );

    const docs = await getCollection(COLLECTIONS.RESULTS)
        .aggregate(pipeline)
        .toArray();

    const uniqueStudents = new Set<string>();
    let passedCount = 0;
    let failedCount = 0;
    let sumMarks = 0;
    let sumPercentage = 0;

    const examMap = new Map<
        string,
        {
            examId: string;
            examName: string;
            className: string | null;
            students: Set<string>;
            totalEntries: number;
            passed: number;
            failed: number;
            sumPct: number;
        }
    >();

    const results: AcademicStudentResultRow[] = docs.map((doc) => {
        const examIdStr = doc.examId.toString();
        const examName = String(doc.examDoc?.name ?? "Exam");
        const studentIdStr = doc.studentId.toString();
        const className =
            typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null;
        const marksObtained = Number(doc.marksObtained ?? 0);
        const totalMarks = Number(doc.totalMarks ?? 100);
        const percentage =
            typeof doc.percentage === "number"
                ? doc.percentage
                : totalMarks > 0
                  ? Math.round((marksObtained / totalMarks) * 10000) / 100
                  : 0;
        const isPassed = Boolean(doc.isPassed);

        uniqueStudents.add(studentIdStr);
        if (isPassed) passedCount += 1;
        else failedCount += 1;
        sumMarks += marksObtained;
        sumPercentage += percentage;

        const existingExam = examMap.get(examIdStr);
        if (existingExam) {
            existingExam.students.add(studentIdStr);
            existingExam.totalEntries += 1;
            if (isPassed) existingExam.passed += 1;
            else existingExam.failed += 1;
            existingExam.sumPct += percentage;
        } else {
            examMap.set(examIdStr, {
                examId: examIdStr,
                examName,
                className,
                students: new Set([studentIdStr]),
                totalEntries: 1,
                passed: isPassed ? 1 : 0,
                failed: isPassed ? 0 : 1,
                sumPct: percentage,
            });
        }

        return {
            id: doc._id.toString(),
            examId: examIdStr,
            examName,
            studentId: studentIdStr,
            studentCode: String(doc.studentDoc?.studentId ?? ""),
            studentName: String(doc.studentUser?.name ?? "Unknown Student"),
            rollNumber:
                typeof doc.studentDoc?.rollNumber === "number"
                    ? doc.studentDoc.rollNumber
                    : 0,
            className,
            sectionName:
                typeof doc.sectionDoc?.name === "string"
                    ? doc.sectionDoc.name
                    : null,
            subjectName: String(doc.subjectDoc?.name ?? "Subject"),
            marksObtained,
            totalMarks,
            percentage,
            grade: String(doc.grade ?? "F"),
            isPassed,
        };
    });

    const totalEntries = results.length;
    const examBreakdown: AcademicExamBreakdownRow[] = Array.from(
        examMap.values()
    ).map((e) => ({
        examId: e.examId,
        examName: e.examName,
        className: e.className,
        totalStudents: e.students.size,
        totalEntries: e.totalEntries,
        passed: e.passed,
        failed: e.failed,
        averagePercentage:
            e.totalEntries > 0
                ? Math.round((e.sumPct / e.totalEntries) * 10) / 10
                : 0,
        passPercentage:
            e.totalEntries > 0
                ? Math.round((e.passed / e.totalEntries) * 100)
                : 0,
    }));

    return {
        summary: {
            totalStudents: uniqueStudents.size,
            totalEntries,
            passed: passedCount,
            failed: failedCount,
            averageMarks:
                totalEntries > 0
                    ? Math.round((sumMarks / totalEntries) * 10) / 10
                    : 0,
            averagePercentage:
                totalEntries > 0
                    ? Math.round((sumPercentage / totalEntries) * 10) / 10
                    : 0,
            passPercentage:
                totalEntries > 0
                    ? Math.round((passedCount / totalEntries) * 100)
                    : 0,
        },
        examBreakdown,
        results,
    };
};

export const getStudentOverviewReport =
    async (): Promise<StudentOverviewReportResult> => {
        const studentsCol = getCollection(COLLECTIONS.STUDENTS);

        const [
            totalActiveStudents,
            totalInactiveStudents,
            distributionDocs,
            genderDocs,
        ] = await Promise.all([
            studentsCol.countDocuments({ isActive: { $ne: false } }),
            studentsCol.countDocuments({ isActive: false }),
            studentsCol
                .aggregate<{
                    classId: ObjectId;
                    sectionId: ObjectId;
                    className: string;
                    academicYear: string;
                    sectionName: string;
                    count: number;
                }>([
                    { $match: { isActive: { $ne: false } } },
                    {
                        $group: {
                            _id: {
                                classId: "$classId",
                                sectionId: "$sectionId",
                            },
                            count: { $sum: 1 },
                        },
                    },
                    {
                        $lookup: {
                            from: COLLECTIONS.CLASSES,
                            localField: "_id.classId",
                            foreignField: "_id",
                            pipeline: [
                                {
                                    $project: {
                                        _id: 1,
                                        name: 1,
                                        academicYear: 1,
                                    },
                                },
                            ],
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
                            localField: "_id.sectionId",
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
                    {
                        $project: {
                            classId: "$_id.classId",
                            sectionId: "$_id.sectionId",
                            className: {
                                $ifNull: ["$classDoc.name", "Unassigned"],
                            },
                            academicYear: {
                                $ifNull: ["$classDoc.academicYear", ""],
                            },
                            sectionName: {
                                $ifNull: ["$sectionDoc.name", "Unassigned"],
                            },
                            count: 1,
                        },
                    },
                    { $sort: { className: 1, sectionName: 1 } },
                ])
                .toArray(),
            studentsCol
                .aggregate<{ _id: string; count: number }>([
                    {
                        $match: {
                            isActive: { $ne: false },
                            gender: { $type: "string", $ne: "" },
                        },
                    },
                    {
                        $group: {
                            _id: { $toLower: "$gender" },
                            count: { $sum: 1 },
                        },
                    },
                    { $sort: { count: -1 } },
                ])
                .toArray(),
        ]);

        return {
            totalActiveStudents,
            totalInactiveStudents,
            classSectionDistribution: distributionDocs.map((d) => ({
                classId:
                    d.classId instanceof ObjectId ? d.classId.toString() : "",
                className: String(d.className ?? "Unassigned"),
                academicYear: String(d.academicYear ?? ""),
                sectionId:
                    d.sectionId instanceof ObjectId
                        ? d.sectionId.toString()
                        : "",
                sectionName: String(d.sectionName ?? "Unassigned"),
                count: d.count,
            })),
            genderDistribution: genderDocs
                .filter((g) => typeof g._id === "string" && g._id.trim() !== "")
                .map((g) => ({
                    gender: g._id,
                    count: g.count,
                })),
        };
    };
