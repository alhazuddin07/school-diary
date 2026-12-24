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
import type {
    AttendanceFormOptions,
    AttendanceRecordItem,
    AttendanceReportResult,
    AttendanceSheetResult,
    AttendanceStatus,
    AttendanceSummaryStats,
    PaginatedAttendanceResult,
    StudentAttendanceReportRow,
} from "./attendance.types.js";
import type {
    AttendanceReportQuery,
    AttendanceSheetQuery,
    CreateAttendanceInput,
    ListAttendanceQuery,
    UpdateAttendanceInput,
} from "./attendance.validation.js";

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

const toAttendanceStatus = (value: unknown): AttendanceStatus => {
    if (
        value === "present" ||
        value === "absent" ||
        value === "late" ||
        value === "excused"
    ) {
        return value;
    }
    return "present";
};

const computeSummary = (
    counts: Record<AttendanceStatus, number>
): AttendanceSummaryStats => {
    const total =
        counts.present + counts.absent + counts.late + counts.excused;
    const attendanceRate =
        total > 0
            ? Math.round(((counts.present + counts.late) / total) * 100)
            : 0;

    return {
        ...counts,
        total,
        attendanceRate,
    };
};

const buildEmptySummary = (): AttendanceSummaryStats => ({
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    total: 0,
    attendanceRate: 0,
});

const mapMongoDuplicateError = (error: unknown): never => {
    if (error instanceof MongoServerError && error.code === 11000) {
        throw new AppError(
            "Attendance has already been marked for this student on the selected date.",
            409
        );
    }
    throw error;
};

interface ClassSectionPair {
    classId: ObjectId;
    sectionId: ObjectId;
}

const getTeacherAuthorizedPairs = async (
    userId: string
): Promise<{ teacherProfileId: ObjectId; pairs: ClassSectionPair[] } | null> => {
    const userObjectId = toObjectId(userId, "userId");
    const teacherProfile = await getCollection(COLLECTIONS.TEACHERS).findOne(
        { userId: userObjectId },
        { projection: { _id: 1, isActive: 1 } }
    );

    if (!teacherProfile || teacherProfile.isActive === false) {
        return null;
    }

    const assignments = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
        .find({ teacherId: teacherProfile._id })
        .toArray();

    const pairMap = new Map<string, ClassSectionPair>();
    for (const a of assignments) {
        if (a.classId instanceof ObjectId && a.sectionId instanceof ObjectId) {
            const key = `${a.classId.toString()}:${a.sectionId.toString()}`;
            if (!pairMap.has(key)) {
                pairMap.set(key, {
                    classId: a.classId,
                    sectionId: a.sectionId,
                });
            }
        }
    }

    return {
        teacherProfileId: teacherProfile._id,
        pairs: Array.from(pairMap.values()),
    };
};

const getParentLinkedStudentIds = async (
    userId: string
): Promise<ObjectId[]> => {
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

    const candidateIds = links
        .map((l) => l.studentId)
        .filter((id): id is ObjectId => id instanceof ObjectId);

    if (candidateIds.length === 0) {
        return [];
    }

    const activeStudents = await getCollection(COLLECTIONS.STUDENTS)
        .find(
            { _id: { $in: candidateIds }, isActive: { $ne: false } },
            { projection: { _id: 1 } }
        )
        .toArray();

    return activeStudents.map((s) => s._id);
};

const getStudentOwnProfileId = async (
    userId: string
): Promise<ObjectId | null> => {
    const userObjectId = toObjectId(userId, "userId");
    const student = await getCollection(COLLECTIONS.STUDENTS).findOne(
        { userId: userObjectId, isActive: { $ne: false } },
        { projection: { _id: 1 } }
    );
    return student ? student._id : null;
};

const ensureClassAndSectionValid = async (
    classObjectId: ObjectId,
    sectionObjectId: ObjectId
): Promise<{ className: string; sectionName: string }> => {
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

    return {
        className: String(classDoc.name ?? ""),
        sectionName: String(sectionDoc.name ?? ""),
    };
};

const ensureTeacherAuthorizedForClassSection = async (
    user: AuthenticatedUser,
    classObjectId: ObjectId,
    sectionObjectId: ObjectId
): Promise<void> => {
    if (user.role === "admin") {
        return;
    }

    const authInfo = await getTeacherAuthorizedPairs(user.id);
    if (!authInfo) {
        throw new AppError(
            "Active teacher profile is required to manage attendance.",
            403
        );
    }

    const isAssigned = authInfo.pairs.some(
        (pair) =>
            pair.classId.equals(classObjectId) &&
            pair.sectionId.equals(sectionObjectId)
    );

    if (!isAssigned) {
        throw new AppError(
            "You are not assigned to this class and section.",
            403
        );
    }
};

const buildAttendanceLookupStages = (): Document[] => [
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
            from: COLLECTIONS.USERS,
            localField: "markedBy",
            foreignField: "_id",
            pipeline: [{ $project: { _id: 1, name: 1 } }],
            as: "markedByUser",
        },
    },
    { $unwind: { path: "$markedByUser", preserveNullAndEmptyArrays: true } },
];

const mapAttendanceDoc = (doc: Document): AttendanceRecordItem => ({
    id: doc._id.toString(),
    studentId: doc.studentId.toString(),
    studentCode: String(doc.studentDoc?.studentId ?? ""),
    studentName: String(doc.studentUser?.name ?? "Unknown Student"),
    rollNumber:
        typeof doc.studentDoc?.rollNumber === "number"
            ? doc.studentDoc.rollNumber
            : 0,
    classId: doc.classId.toString(),
    className: typeof doc.classDoc?.name === "string" ? doc.classDoc.name : null,
    sectionId: doc.sectionId.toString(),
    sectionName:
        typeof doc.sectionDoc?.name === "string" ? doc.sectionDoc.name : null,
    markedBy: doc.markedBy.toString(),
    markedByName:
        typeof doc.markedByUser?.name === "string"
            ? doc.markedByUser.name
            : null,
    date: toIsoOrNull(doc.date) ?? new Date().toISOString(),
    dateKey: toDateKey(doc.dateKey ?? doc.date),
    status: toAttendanceStatus(doc.status),
    remarks: typeof doc.remarks === "string" ? doc.remarks : null,
    createdAt: toIsoOrNull(doc.createdAt),
    updatedAt: toIsoOrNull(doc.updatedAt),
});

export const getAttendanceFormOptions = async (
    user: AuthenticatedUser
): Promise<AttendanceFormOptions> => {
    let classFilter: Filter<Document> = { isActive: { $ne: false } };
    let sectionFilter: Filter<Document> = { isActive: { $ne: false } };
    let studentFilter: Filter<Document> = { isActive: { $ne: false } };

    if (user.role === "teacher") {
        const authInfo = await getTeacherAuthorizedPairs(user.id);
        if (!authInfo || authInfo.pairs.length === 0) {
            return { classes: [], sections: [], students: [] };
        }
        const classIds = authInfo.pairs.map((p) => p.classId);
        const sectionIds = authInfo.pairs.map((p) => p.sectionId);
        classFilter = { _id: { $in: classIds } };
        sectionFilter = { _id: { $in: sectionIds } };
        studentFilter = { $or: authInfo.pairs, isActive: { $ne: false } };
    } else if (user.role === "parent") {
        const linkedIds = await getParentLinkedStudentIds(user.id);
        if (linkedIds.length === 0) {
            return { classes: [], sections: [], students: [] };
        }
        studentFilter = { _id: { $in: linkedIds }, isActive: { $ne: false } };
        classFilter = { _id: { $in: [] } };
        sectionFilter = { _id: { $in: [] } };
    } else if (user.role === "student") {
        const ownId = await getStudentOwnProfileId(user.id);
        if (!ownId) {
            return { classes: [], sections: [], students: [] };
        }
        studentFilter = { _id: ownId, isActive: { $ne: false } };
        classFilter = { _id: { $in: [] } };
        sectionFilter = { _id: { $in: [] } };
    }

    const [classDocs, sectionDocs, studentDocs] = await Promise.all([
        getCollection(COLLECTIONS.CLASSES)
            .find(classFilter)
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.SECTIONS)
            .find(sectionFilter)
            .sort({ name: 1 })
            .toArray(),
        getCollection(COLLECTIONS.STUDENTS)
            .aggregate([
                { $match: studentFilter },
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
                {
                    $lookup: {
                        from: COLLECTIONS.CLASSES,
                        localField: "classId",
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
                        localField: "sectionId",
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
                { $sort: { rollNumber: 1, "user.name": 1 } },
            ])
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
            classId: s.classId?.toString() ?? "",
            name: String(s.name ?? ""),
        })),
        students: studentDocs.map((st) => ({
            id: st._id.toString(),
            studentCode: String(st.studentId ?? ""),
            name: String(st.user?.name ?? "Unknown Student"),
            classId: st.classId?.toString() ?? "",
            sectionId: st.sectionId?.toString() ?? "",
            className:
                typeof st.classDoc?.name === "string"
                    ? st.classDoc.name
                    : null,
            sectionName:
                typeof st.sectionDoc?.name === "string"
                    ? st.sectionDoc.name
                    : null,
        })),
    };
};

export const getAttendanceSheet = async (
    user: AuthenticatedUser,
    query: AttendanceSheetQuery
): Promise<AttendanceSheetResult> => {
    const classObjectId = toObjectId(query.classId, "classId");
    const sectionObjectId = toObjectId(query.sectionId, "sectionId");

    const { className, sectionName } = await ensureClassAndSectionValid(
        classObjectId,
        sectionObjectId
    );
    await ensureTeacherAuthorizedForClassSection(
        user,
        classObjectId,
        sectionObjectId
    );

    const students = await getCollection(COLLECTIONS.STUDENTS)
        .aggregate([
            {
                $match: {
                    classId: classObjectId,
                    sectionId: sectionObjectId,
                    isActive: { $ne: false },
                },
            },
            {
                $lookup: {
                    from: COLLECTIONS.USERS,
                    localField: "userId",
                    foreignField: "_id",
                    pipeline: [{ $project: { _id: 1, name: 1 } }],
                    as: "user",
                },
            },
            { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
            { $sort: { rollNumber: 1, "user.name": 1 } },
        ])
        .toArray();

    const studentIds = students.map((s) => s._id);
    const existingAttendance =
        studentIds.length > 0
            ? await getCollection(COLLECTIONS.ATTENDANCE)
                  .find({
                      studentId: { $in: studentIds },
                      dateKey: query.date,
                  })
                  .toArray()
            : [];

    const attendanceByStudentId = new Map<string, Document>();
    for (const att of existingAttendance) {
        attendanceByStudentId.set(att.studentId.toString(), att);
    }

    return {
        classId: query.classId,
        className,
        sectionId: query.sectionId,
        sectionName,
        dateKey: query.date,
        students: students.map((s) => {
            const att = attendanceByStudentId.get(s._id.toString());
            return {
                studentId: s._id.toString(),
                studentCode: String(s.studentId ?? ""),
                name: String(s.user?.name ?? "Unknown Student"),
                rollNumber: typeof s.rollNumber === "number" ? s.rollNumber : 0,
                attendanceId: att ? att._id.toString() : null,
                status: att ? toAttendanceStatus(att.status) : null,
                remarks:
                    att && typeof att.remarks === "string" ? att.remarks : null,
            };
        }),
    };
};

export const createAttendance = async (
    user: AuthenticatedUser,
    input: CreateAttendanceInput
): Promise<AttendanceRecordItem[]> => {
    const classObjectId = toObjectId(input.classId, "classId");
    const sectionObjectId = toObjectId(input.sectionId, "sectionId");
    const markedByObjectId = toObjectId(user.id, "markedBy");

    await ensureClassAndSectionValid(classObjectId, sectionObjectId);
    await ensureTeacherAuthorizedForClassSection(
        user,
        classObjectId,
        sectionObjectId
    );

    const normalizedRecords =
        "records" in input
            ? input.records
            : [
                  {
                      studentId: input.studentId,
                      status: input.status,
                      remarks: input.remarks,
                  },
              ];

    const seenStudentIds = new Set<string>();
    const studentObjectIds: ObjectId[] = [];
    for (const rec of normalizedRecords) {
        if (seenStudentIds.has(rec.studentId)) {
            throw new AppError(
                "Duplicate student entries found in the attendance payload.",
                400
            );
        }
        seenStudentIds.add(rec.studentId);
        studentObjectIds.push(toObjectId(rec.studentId, "studentId"));
    }

    // Validate all students exist, are active, and belong to the selected class & section
    const validStudents = await getCollection(COLLECTIONS.STUDENTS)
        .find(
            {
                _id: { $in: studentObjectIds },
                classId: classObjectId,
                sectionId: sectionObjectId,
                isActive: { $ne: false },
            },
            { projection: { _id: 1 } }
        )
        .toArray();

    if (validStudents.length !== studentObjectIds.length) {
        throw new AppError(
            "One or more students are invalid, inactive, or do not belong to the selected class and section.",
            400
        );
    }

    const attendanceCol = getCollection(COLLECTIONS.ATTENDANCE);
    const existingForDate = await attendanceCol.findOne(
        {
            studentId: { $in: studentObjectIds },
            dateKey: input.date,
        },
        { projection: { _id: 1 } }
    );

    if (existingForDate) {
        throw new AppError(
            "Attendance has already been marked for one or more selected students on this date.",
            409
        );
    }

    const normalizedDate = toDateFromKey(input.date);
    const now = new Date();

    const docsToInsert: Document[] = normalizedRecords.map((rec) => {
        const doc: Document = {
            studentId: toObjectId(rec.studentId, "studentId"),
            classId: classObjectId,
            sectionId: sectionObjectId,
            markedBy: markedByObjectId,
            date: normalizedDate,
            dateKey: input.date,
            status: rec.status,
            createdAt: now,
            updatedAt: now,
        };
        if (rec.remarks !== undefined) {
            doc.remarks = rec.remarks;
        }
        return doc;
    });

    let insertedIds: ObjectId[] = [];
    try {
        const result = await attendanceCol.insertMany(docsToInsert, {
            ordered: true,
        });
        insertedIds = Object.values(result.insertedIds);
    } catch (error) {
        return mapMongoDuplicateError(error);
    }

    const createdDocs = await attendanceCol
        .aggregate([
            { $match: { _id: { $in: insertedIds } } },
            ...buildAttendanceLookupStages(),
        ])
        .toArray();

    return createdDocs.map(mapAttendanceDoc);
};

export const updateAttendance = async (
    user: AuthenticatedUser,
    id: string,
    input: UpdateAttendanceInput
): Promise<AttendanceRecordItem> => {
    const attendanceObjectId = toObjectId(id, "attendance ID");
    const attendanceCol = getCollection(COLLECTIONS.ATTENDANCE);

    const existing = await attendanceCol.findOne({ _id: attendanceObjectId });
    if (!existing) {
        throw new AppError("Attendance record not found.", 404);
    }

    await ensureTeacherAuthorizedForClassSection(
        user,
        existing.classId as ObjectId,
        existing.sectionId as ObjectId
    );

    const updateFields: Document = {
        markedBy: toObjectId(user.id, "markedBy"),
        updatedAt: new Date(),
    };

    if (input.status !== undefined) {
        updateFields.status = input.status;
    }
    if (input.remarks !== undefined) {
        updateFields.remarks = input.remarks;
    }

    await attendanceCol.updateOne(
        { _id: attendanceObjectId },
        { $set: updateFields }
    );

    const docs = await attendanceCol
        .aggregate([
            { $match: { _id: attendanceObjectId } },
            ...buildAttendanceLookupStages(),
        ])
        .toArray();

    return mapAttendanceDoc(docs[0]);
};

const resolveScopedMatchFilter = async (
    user: AuthenticatedUser,
    filters: {
        classId?: string;
        sectionId?: string;
        studentId?: string;
        status?: "all" | AttendanceStatus;
        date?: string;
        startDate?: string;
        endDate?: string;
    }
): Promise<{ empty: boolean; matchFilter: Filter<Document> }> => {
    const matchFilter: Filter<Document> = {};

    if (user.role === "teacher") {
        const authInfo = await getTeacherAuthorizedPairs(user.id);
        if (!authInfo || authInfo.pairs.length === 0) {
            return { empty: true, matchFilter };
        }

        if (filters.classId || filters.sectionId) {
            const cObj = filters.classId
                ? toObjectId(filters.classId, "classId")
                : null;
            const sObj = filters.sectionId
                ? toObjectId(filters.sectionId, "sectionId")
                : null;

            const matchingPairs = authInfo.pairs.filter(
                (p) =>
                    (!cObj || p.classId.equals(cObj)) &&
                    (!sObj || p.sectionId.equals(sObj))
            );
            if (matchingPairs.length === 0) {
                throw new AppError(
                    "You are not assigned to the requested class or section.",
                    403
                );
            }
            matchFilter.$or = matchingPairs;
        } else {
            matchFilter.$or = authInfo.pairs;
        }

        if (filters.studentId) {
            const stuObj = toObjectId(filters.studentId, "studentId");
            const stu = await getCollection(COLLECTIONS.STUDENTS).findOne(
                { _id: stuObj },
                { projection: { classId: 1, sectionId: 1 } }
            );
            if (
                !stu ||
                !authInfo.pairs.some(
                    (p) =>
                        p.classId.equals(stu.classId) &&
                        p.sectionId.equals(stu.sectionId)
                )
            ) {
                throw new AppError(
                    "You do not have access to this student's attendance.",
                    403
                );
            }
            matchFilter.studentId = stuObj;
        }
    } else if (user.role === "parent") {
        const linkedIds = await getParentLinkedStudentIds(user.id);
        if (linkedIds.length === 0) {
            return { empty: true, matchFilter };
        }

        if (filters.studentId) {
            const stuObj = toObjectId(filters.studentId, "studentId");
            if (!linkedIds.some((id) => id.equals(stuObj))) {
                throw new AppError(
                    "You do not have access to this student's attendance.",
                    403
                );
            }
            matchFilter.studentId = stuObj;
        } else {
            matchFilter.studentId = { $in: linkedIds };
        }
    } else if (user.role === "student") {
        const ownId = await getStudentOwnProfileId(user.id);
        if (!ownId) {
            return { empty: true, matchFilter };
        }

        if (filters.studentId) {
            const stuObj = toObjectId(filters.studentId, "studentId");
            if (!ownId.equals(stuObj)) {
                throw new AppError(
                    "You can only view your own attendance.",
                    403
                );
            }
        }
        matchFilter.studentId = ownId;
    } else {
        // Admin
        if (filters.classId) {
            matchFilter.classId = toObjectId(filters.classId, "classId");
        }
        if (filters.sectionId) {
            matchFilter.sectionId = toObjectId(filters.sectionId, "sectionId");
        }
        if (filters.studentId) {
            matchFilter.studentId = toObjectId(filters.studentId, "studentId");
        }
    }

    if (filters.status && filters.status !== "all") {
        matchFilter.status = filters.status;
    }

    if (filters.date) {
        const d = toDateFromKey(filters.date);
        const nextDay = new Date(d);
        nextDay.setUTCDate(nextDay.getUTCDate() + 1);
        matchFilter.date = { $gte: d, $lt: nextDay };
    } else if (filters.startDate || filters.endDate) {
        const dateRange: Record<string, Date> = {};
        if (filters.startDate) {
            dateRange.$gte = toDateFromKey(filters.startDate);
        }
        if (filters.endDate) {
            const end = toDateFromKey(filters.endDate);
            end.setUTCDate(end.getUTCDate() + 1);
            dateRange.$lt = end;
        }
        matchFilter.date = dateRange;
    }

    return { empty: false, matchFilter };
};

export const listAttendance = async (
    user: AuthenticatedUser,
    query: ListAttendanceQuery
): Promise<PaginatedAttendanceResult> => {
    const { empty, matchFilter } = await resolveScopedMatchFilter(user, query);
    if (empty) {
        return {
            records: [],
            summary: buildEmptySummary(),
            pagination: {
                page: query.page,
                limit: query.limit,
                total: 0,
                totalPages: 1,
            },
        };
    }

    const pipeline: Document[] = [
        { $match: matchFilter },
        ...buildAttendanceLookupStages(),
    ];

    if (query.search) {
        const regex = { $regex: escapeRegex(query.search), $options: "i" };
        pipeline.push({
            $match: {
                $or: [
                    { "studentUser.name": regex },
                    { "studentDoc.studentId": regex },
                    { remarks: regex },
                ],
            },
        });
    }

    const sortDir = query.sortOrder === "asc" ? 1 : -1;
    const skip = (query.page - 1) * query.limit;

    pipeline.push({
        $sort: { date: sortDir, "studentDoc.rollNumber": 1, _id: sortDir },
    });

    pipeline.push({
        $facet: {
            metadata: [{ $count: "total" }],
            summary: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
            items: [{ $skip: skip }, { $limit: query.limit }],
        },
    });

    const [result] = await getCollection(COLLECTIONS.ATTENDANCE)
        .aggregate<{
            metadata: { total: number }[];
            summary: { _id: string; count: number }[];
            items: Document[];
        }>(pipeline)
        .toArray();

    const total = result?.metadata[0]?.total ?? 0;
    const totalPages = total === 0 ? 1 : Math.ceil(total / query.limit);

    const counts: Record<AttendanceStatus, number> = {
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
    };
    for (const row of result?.summary ?? []) {
        if (
            row._id === "present" ||
            row._id === "absent" ||
            row._id === "late" ||
            row._id === "excused"
        ) {
            counts[row._id] = row.count;
        }
    }

    return {
        records: (result?.items ?? []).map(mapAttendanceDoc),
        summary: computeSummary(counts),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const getAttendanceReport = async (
    user: AuthenticatedUser,
    query: AttendanceReportQuery
): Promise<AttendanceReportResult> => {
    const { empty, matchFilter } = await resolveScopedMatchFilter(user, query);
    if (empty) {
        return {
            summary: buildEmptySummary(),
            studentBreakdown: [],
        };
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
            { $sort: { rollNumber: 1, studentName: 1 } },
        ])
        .toArray();

    const totals: Record<AttendanceStatus, number> = {
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
    };

    const studentBreakdown: StudentAttendanceReportRow[] = rows.map((row) => {
        totals.present += row.present;
        totals.absent += row.absent;
        totals.late += row.late;
        totals.excused += row.excused;

        const stats = computeSummary({
            present: row.present,
            absent: row.absent,
            late: row.late,
            excused: row.excused,
        });

        return {
            studentId: row._id.toString(),
            studentCode: String(row.studentCode ?? ""),
            studentName: String(row.studentName ?? "Unknown Student"),
            className: row.className ?? null,
            sectionName: row.sectionName ?? null,
            rollNumber: typeof row.rollNumber === "number" ? row.rollNumber : 0,
            ...stats,
        };
    });

    return {
        summary: computeSummary(totals),
        studentBreakdown,
    };
};
