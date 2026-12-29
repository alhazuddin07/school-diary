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
    EXAM_STATUSES,
    EXAM_TYPES,
    type ExamFormOptions,
    type ExamItem,
    type ExamMarksSheet,
    type ExamResultItem,
    type ExamStatus,
    type ExamSubjectSummary,
    type ExamType,
    type PaginatedExamsResult,
    type PublishedExamResultGroup,
} from "./exams.types.js";
import type {
    CreateExamInput,
    ListExamsQuery,
    SaveResultInput,
    UpdateExamInput,
} from "./exams.validation.js";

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
    if (value instanceof Date) return value.toISOString();
    if (typeof value === "string") return value;
    return null;
};

const normalizeExamType = (val: unknown): ExamType => {
    return typeof val === "string" && (EXAM_TYPES as readonly string[]).includes(val)
        ? (val as ExamType)
        : "other";
};

const normalizeExamStatus = (val: unknown): ExamStatus => {
    return typeof val === "string" &&
        (EXAM_STATUSES as readonly string[]).includes(val)
        ? (val as ExamStatus)
        : "scheduled";
};

export const calculateGradeAndPass = (
    marksObtained: number,
    totalMarks: number,
    passMarks: number
): { percentage: number; grade: string; isPassed: boolean } => {
    const percentage =
        totalMarks > 0
            ? Math.round((marksObtained / totalMarks) * 1000) / 10
            : 0;
    const isPassed = marksObtained >= passMarks;

    let grade = "F";
    if (isPassed) {
        if (percentage >= 90) grade = "A+";
        else if (percentage >= 80) grade = "A";
        else if (percentage >= 70) grade = "B";
        else if (percentage >= 60) grade = "C";
        else if (percentage >= 50) grade = "D";
        else grade = "E";
    }

    return { percentage, grade, isPassed };
};

const validateExamReferences = async (
    classObjectId: ObjectId,
    sectionObjectId: ObjectId | undefined,
    subjectObjectIds: ObjectId[]
): Promise<{ academicYear: string }> => {
    const classDoc = await getCollection(COLLECTIONS.CLASSES).findOne({
        _id: classObjectId,
    });
    if (!classDoc || classDoc.isActive === false) {
        throw new AppError("Selected class does not exist or is inactive.", 400);
    }

    if (sectionObjectId) {
        const secDoc = await getCollection(COLLECTIONS.SECTIONS).findOne({
            _id: sectionObjectId,
        });
        if (!secDoc || secDoc.isActive === false) {
            throw new AppError(
                "Selected section does not exist or is inactive.",
                400
            );
        }
        if (
            !(secDoc.classId instanceof ObjectId) ||
            !secDoc.classId.equals(classObjectId)
        ) {
            throw new AppError(
                "Selected section does not belong to the selected class.",
                400
            );
        }
    }

    const activeSubjects = await getCollection(COLLECTIONS.SUBJECTS)
        .find({ _id: { $in: subjectObjectIds }, isActive: { $ne: false } })
        .project({ _id: 1 })
        .toArray();
    if (activeSubjects.length !== subjectObjectIds.length) {
        throw new AppError(
            "One or more selected subjects do not exist or are inactive.",
            400
        );
    }

    return { academicYear: String(classDoc.academicYear ?? "2026") };
};

const enrichExams = async (docs: Document[]): Promise<ExamItem[]> => {
    if (docs.length === 0) return [];

    const classIds: ObjectId[] = [];
    const sectionIds: ObjectId[] = [];
    const subjectIds: ObjectId[] = [];
    const examIds = docs.map((d) => d._id as ObjectId);

    const seenC = new Set<string>();
    const seenSec = new Set<string>();
    const seenSub = new Set<string>();

    for (const d of docs) {
        if (d.classId instanceof ObjectId && !seenC.has(d.classId.toString())) {
            seenC.add(d.classId.toString());
            classIds.push(d.classId);
        }
        if (d.sectionId instanceof ObjectId && !seenSec.has(d.sectionId.toString())) {
            seenSec.add(d.sectionId.toString());
            sectionIds.push(d.sectionId);
        }
        if (Array.isArray(d.subjectIds)) {
            for (const sid of d.subjectIds) {
                if (sid instanceof ObjectId && !seenSub.has(sid.toString())) {
                    seenSub.add(sid.toString());
                    subjectIds.push(sid);
                }
            }
        }
    }

    const [classDocs, sectionDocs, subjectDocs, resultCounts] = await Promise.all([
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
        getCollection(COLLECTIONS.RESULTS)
            .aggregate<{ _id: ObjectId; count: number }>([
                { $match: { examId: { $in: examIds } } },
                { $group: { _id: "$examId", count: { $sum: 1 } } },
            ])
            .toArray(),
    ]);

    const classMap = new Map(classDocs.map((c) => [c._id.toString(), String(c.name ?? "")]));
    const sectionMap = new Map(sectionDocs.map((s) => [s._id.toString(), String(s.name ?? "")]));
    const subjectMap = new Map<string, ExamSubjectSummary>(
        subjectDocs.map((s) => [
            s._id.toString(),
            {
                id: s._id.toString(),
                name: String(s.name ?? ""),
                code: String(s.code ?? ""),
            },
        ])
    );
    const countMap = new Map(resultCounts.map((r) => [r._id.toString(), r.count]));

    return docs.map((doc) => {
        const docSubIds: string[] = Array.isArray(doc.subjectIds)
            ? doc.subjectIds
                  .filter((id): id is ObjectId => id instanceof ObjectId)
                  .map((id) => id.toString())
            : [];

        return {
            id: doc._id.toString(),
            title: String(doc.name ?? ""),
            examType: normalizeExamType(doc.examType),
            academicYear: String(doc.academicYear ?? ""),
            classId: doc.classId.toString(),
            className: classMap.get(doc.classId.toString()) ?? null,
            sectionId: doc.sectionId instanceof ObjectId ? doc.sectionId.toString() : null,
            sectionName:
                doc.sectionId instanceof ObjectId
                    ? sectionMap.get(doc.sectionId.toString()) ?? null
                    : null,
            subjectIds: docSubIds,
            subjects: docSubIds
                .map((sid) => subjectMap.get(sid))
                .filter((s): s is ExamSubjectSummary => Boolean(s)),
            examDate: toIsoOrNull(doc.startDate) ?? new Date().toISOString(),
            examDateKey: toDateKey(doc.examDateKey ?? doc.startDate),
            totalMarks: typeof doc.totalMarks === "number" ? doc.totalMarks : 100,
            passMarks: typeof doc.passMarks === "number" ? doc.passMarks : 33,
            status: normalizeExamStatus(doc.status),
            resultsCount: countMap.get(doc._id.toString()) ?? 0,
            createdAt: toIsoOrNull(doc.createdAt),
            updatedAt: toIsoOrNull(doc.updatedAt),
        };
    });
};

const getTeacherAssignmentScope = async (userId: string) => {
    const userObjectId = toObjectId(userId, "userId");
    const teacher = await getCollection(COLLECTIONS.TEACHERS).findOne({
        userId: userObjectId,
    });
    if (!teacher || teacher.isActive === false) {
        return { active: false, assignments: [] as Document[] };
    }

    const assignments = await getCollection(COLLECTIONS.TEACHER_ASSIGNMENTS)
        .find({ teacherId: teacher._id })
        .toArray();
    return { active: true, assignments };
};

export const getExamFormOptions = async (
    user: AuthenticatedUser
): Promise<ExamFormOptions> => {
    if (user.role === "parent") {
        const userObjectId = toObjectId(user.id, "userId");
        const parent = await getCollection(COLLECTIONS.PARENTS).findOne({
            userId: userObjectId,
        });
        if (!parent || parent.isActive === false) {
            return { classes: [], sections: [], subjects: [], children: [] };
        }
        const links = await getCollection(COLLECTIONS.PARENT_STUDENTS)
            .find({ parentId: parent._id })
            .toArray();
        const studentIds = links
            .map((l) => l.studentId)
            .filter((id): id is ObjectId => id instanceof ObjectId);
        if (studentIds.length === 0) {
            return { classes: [], sections: [], subjects: [], children: [] };
        }
        const students = await getCollection(COLLECTIONS.STUDENTS)
            .find({ _id: { $in: studentIds }, isActive: { $ne: false } })
            .toArray();
        const uIds = students
            .map((s) => s.userId)
            .filter((id): id is ObjectId => id instanceof ObjectId);
        const cIds = students
            .map((s) => s.classId)
            .filter((id): id is ObjectId => id instanceof ObjectId);
        const sIds = students
            .map((s) => s.sectionId)
            .filter((id): id is ObjectId => id instanceof ObjectId);

        const [users, classes, sections] = await Promise.all([
            uIds.length > 0
                ? getCollection(COLLECTIONS.USERS).find({ _id: { $in: uIds } }).toArray()
                : Promise.resolve([]),
            cIds.length > 0
                ? getCollection(COLLECTIONS.CLASSES).find({ _id: { $in: cIds } }).toArray()
                : Promise.resolve([]),
            sIds.length > 0
                ? getCollection(COLLECTIONS.SECTIONS).find({ _id: { $in: sIds } }).toArray()
                : Promise.resolve([]),
        ]);
        const uMap = new Map(users.map((u) => [u._id.toString(), String(u.name ?? "Student")]));
        const cMap = new Map(classes.map((c) => [c._id.toString(), String(c.name ?? "")]));
        const sMap = new Map(sections.map((s) => [s._id.toString(), String(s.name ?? "")]));

        return {
            classes: [],
            sections: [],
            subjects: [],
            children: students.map((st) => ({
                studentId: st._id.toString(),
                studentCode: String(st.studentId ?? ""),
                name: st.userId ? uMap.get(st.userId.toString()) ?? "Student" : "Student",
                className: st.classId ? cMap.get(st.classId.toString()) ?? null : null,
                sectionName: st.sectionId ? sMap.get(st.sectionId.toString()) ?? null : null,
            })),
        };
    }

    const [classDocs, sectionDocs, subjectDocs] = await Promise.all([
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
    ]);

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
        subjects: subjectDocs.map((sub) => ({
            id: sub._id.toString(),
            name: String(sub.name ?? ""),
            code: String(sub.code ?? ""),
        })),
        children: [],
    };
};

export const createExam = async (
    user: AuthenticatedUser,
    input: CreateExamInput
): Promise<ExamItem> => {
    const classObjectId = toObjectId(input.classId, "classId");
    const sectionObjectId = input.sectionId
        ? toObjectId(input.sectionId, "sectionId")
        : undefined;
    const subjectObjectIds = Array.from(new Set(input.subjectIds)).map((id) =>
        toObjectId(id, "subjectId")
    );

    const { academicYear } = await validateExamReferences(
        classObjectId,
        sectionObjectId,
        subjectObjectIds
    );

    const examDate = toDateFromKey(input.examDate);
    const now = new Date();
    const doc: Record<string, unknown> = {
        name: input.title,
        examType: input.examType,
        classId: classObjectId,
        subjectIds: subjectObjectIds,
        academicYear,
        startDate: examDate,
        endDate: examDate,
        examDateKey: input.examDate,
        totalMarks: input.totalMarks,
        passMarks: input.passMarks,
        status: input.status,
        createdBy: toObjectId(user.id, "createdBy"),
        createdAt: now,
        updatedAt: now,
    };
    if (sectionObjectId) {
        doc.sectionId = sectionObjectId;
    }

    const result = await getCollection(COLLECTIONS.EXAMS).insertOne(doc);
    const created = await getCollection(COLLECTIONS.EXAMS).findOne({
        _id: result.insertedId,
    });
    const [enriched] = await enrichExams(created ? [created] : []);
    return enriched;
};

export const listExams = async (
    user: AuthenticatedUser,
    query: ListExamsQuery
): Promise<PaginatedExamsResult> => {
    const conditions: Filter<Document>[] = [];
    let empty = false;

    if (user.role === "teacher") {
        const scope = await getTeacherAssignmentScope(user.id);
        if (!scope.active || scope.assignments.length === 0) {
            empty = true;
        } else {
            const orClauses: Filter<Document>[] = scope.assignments.map((a) => ({
                classId: a.classId,
                subjectIds: a.subjectId,
                $or: [
                    { sectionId: { $exists: false } },
                    { sectionId: null },
                    { sectionId: a.sectionId },
                ],
            }));
            conditions.push({ $or: orClauses });
        }
    } else if (user.role === "student") {
        const userObjectId = toObjectId(user.id, "userId");
        const student = await getCollection(COLLECTIONS.STUDENTS).findOne({
            userId: userObjectId,
        });
        if (
            !student ||
            student.isActive === false ||
            !(student.classId instanceof ObjectId)
        ) {
            empty = true;
        } else {
            conditions.push({
                status: { $in: ["scheduled", "published"] },
                classId: student.classId,
                $or:
                    student.sectionId instanceof ObjectId
                        ? [
                              { sectionId: { $exists: false } },
                              { sectionId: null },
                              { sectionId: student.sectionId },
                          ]
                        : [
                              { sectionId: { $exists: false } },
                              { sectionId: null },
                          ],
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
            const sIds = links
                .map((l) => l.studentId)
                .filter((id): id is ObjectId => id instanceof ObjectId);
            const children =
                sIds.length > 0
                    ? await getCollection(COLLECTIONS.STUDENTS)
                          .find({ _id: { $in: sIds }, isActive: { $ne: false } })
                          .toArray()
                    : [];
            const validChildren = children.filter(
                (c) => c.classId instanceof ObjectId
            );

            if (validChildren.length === 0) {
                empty = true;
            } else {
                conditions.push({
                    status: { $in: ["scheduled", "published"] },
                    $or: validChildren.map((c) => ({
                        classId: c.classId,
                        $or:
                            c.sectionId instanceof ObjectId
                                ? [
                                      { sectionId: { $exists: false } },
                                      { sectionId: null },
                                      { sectionId: c.sectionId },
                                  ]
                                : [
                                      { sectionId: { $exists: false } },
                                      { sectionId: null },
                                  ],
                    })),
                });
            }
        }
    }

    if (empty) {
        return {
            exams: [],
            pagination: {
                page: query.page,
                limit: query.limit,
                total: 0,
                totalPages: 0,
            },
        };
    }

    if (query.classId) {
        conditions.push({ classId: toObjectId(query.classId, "classId") });
    }
    if (query.sectionId) {
        conditions.push({ sectionId: toObjectId(query.sectionId, "sectionId") });
    }
    if (query.examType !== "all") {
        conditions.push({ examType: query.examType });
    }
    if (query.status !== "all") {
        if (
            (user.role === "student" || user.role === "parent") &&
            query.status === "draft"
        ) {
            return {
                exams: [],
                pagination: {
                    page: query.page,
                    limit: query.limit,
                    total: 0,
                    totalPages: 0,
                },
            };
        }
        conditions.push({ status: query.status });
    }
    if (query.search) {
        conditions.push({
            name: { $regex: new RegExp(escapeRegex(query.search), "i") },
        });
    }

    const finalFilter: Filter<Document> =
        conditions.length > 0 ? { $and: conditions } : {};

    const sortFieldMap: Record<string, string> = {
        examDate: "startDate",
        title: "name",
        createdAt: "createdAt",
    };
    const sortField = sortFieldMap[query.sortBy] ?? "startDate";
    const sortDir = query.sortOrder === "desc" ? -1 : 1;

    const examsCol = getCollection(COLLECTIONS.EXAMS);
    const total = await examsCol.countDocuments(finalFilter);
    const totalPages = Math.ceil(total / query.limit);
    const docs = await examsCol
        .find(finalFilter)
        .sort({ [sortField]: sortDir, _id: sortDir })
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .toArray();

    return {
        exams: await enrichExams(docs),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages,
        },
    };
};

export const updateExam = async (
    examId: string,
    input: UpdateExamInput
): Promise<ExamItem> => {
    const examObjectId = toObjectId(examId, "exam ID");
    const existing = await getCollection(COLLECTIONS.EXAMS).findOne({
        _id: examObjectId,
    });
    if (!existing) {
        throw new AppError("Exam not found.", 404);
    }

    const nextTotal =
        input.totalMarks ??
        (typeof existing.totalMarks === "number" ? existing.totalMarks : 100);
    const nextPass =
        input.passMarks ??
        (typeof existing.passMarks === "number" ? existing.passMarks : 33);
    if (nextPass > nextTotal) {
        throw new AppError("Pass marks cannot exceed total marks.", 400);
    }

    const nextClassId = input.classId
        ? toObjectId(input.classId, "classId")
        : (existing.classId as ObjectId);
    const nextSectionId =
        input.sectionId !== undefined
            ? input.sectionId
                ? toObjectId(input.sectionId, "sectionId")
                : undefined
            : existing.sectionId instanceof ObjectId
              ? existing.sectionId
              : undefined;
    const nextSubjectIds = input.subjectIds
        ? Array.from(new Set(input.subjectIds)).map((id) =>
              toObjectId(id, "subjectId")
          )
        : Array.isArray(existing.subjectIds)
          ? (existing.subjectIds as ObjectId[])
          : [];

    const { academicYear } = await validateExamReferences(
        nextClassId,
        nextSectionId,
        nextSubjectIds
    );

    const updateSet: Record<string, unknown> = {
        academicYear,
        updatedAt: new Date(),
    };
    const updateUnset: Record<string, string> = {};

    if (input.title !== undefined) updateSet.name = input.title;
    if (input.examType !== undefined) updateSet.examType = input.examType;
    if (input.classId !== undefined) updateSet.classId = nextClassId;
    if (input.sectionId !== undefined) {
        if (nextSectionId) updateSet.sectionId = nextSectionId;
        else updateUnset.sectionId = "";
    }
    if (input.subjectIds !== undefined) updateSet.subjectIds = nextSubjectIds;
    if (input.examDate !== undefined) {
        const d = toDateFromKey(input.examDate);
        updateSet.startDate = d;
        updateSet.endDate = d;
        updateSet.examDateKey = input.examDate;
    }
    if (input.totalMarks !== undefined) updateSet.totalMarks = input.totalMarks;
    if (input.passMarks !== undefined) updateSet.passMarks = input.passMarks;
    if (input.status !== undefined) updateSet.status = input.status;

    const updateOp: Document = { $set: updateSet };
    if (Object.keys(updateUnset).length > 0) {
        updateOp.$unset = updateUnset;
    }

    await getCollection(COLLECTIONS.EXAMS).updateOne(
        { _id: examObjectId },
        updateOp
    );

    const updated = await getCollection(COLLECTIONS.EXAMS).findOne({
        _id: examObjectId,
    });
    const [enriched] = await enrichExams(updated ? [updated] : []);
    return enriched;
};

export const publishExam = async (examId: string): Promise<ExamItem> => {
    const examObjectId = toObjectId(examId, "exam ID");
    const existing = await getCollection(COLLECTIONS.EXAMS).findOne({
        _id: examObjectId,
    });
    if (!existing) {
        throw new AppError("Exam not found.", 404);
    }

    await getCollection(COLLECTIONS.EXAMS).updateOne(
        { _id: examObjectId },
        { $set: { status: "published", updatedAt: new Date() } }
    );

    const updated = await getCollection(COLLECTIONS.EXAMS).findOne({
        _id: examObjectId,
    });
    const [enriched] = await enrichExams(updated ? [updated] : []);
    return enriched;
};

export const deleteExam = async (examId: string): Promise<void> => {
    const examObjectId = toObjectId(examId, "exam ID");
    const existing = await getCollection(COLLECTIONS.EXAMS).findOne({
        _id: examObjectId,
    });
    if (!existing) {
        throw new AppError("Exam not found.", 404);
    }

    await Promise.all([
        getCollection(COLLECTIONS.EXAMS).deleteOne({ _id: examObjectId }),
        getCollection(COLLECTIONS.RESULTS).deleteMany({ examId: examObjectId }),
    ]);
};

export const getExamMarksSheet = async (
    user: AuthenticatedUser,
    examId: string
): Promise<ExamMarksSheet> => {
    const examObjectId = toObjectId(examId, "exam ID");
    const examDoc = await getCollection(COLLECTIONS.EXAMS).findOne({
        _id: examObjectId,
    });
    if (!examDoc) {
        throw new AppError("Exam not found.", 404);
    }

    const [exam] = await enrichExams([examDoc]);
    let allowedSubjects = exam.subjects;
    let allowedSectionIds: ObjectId[] | null = null;
    let authorizedSectionSubjectPairs: Set<string> | null = null;

    if (user.role === "teacher") {
        const scope = await getTeacherAssignmentScope(user.id);
        if (!scope.active) {
            throw new AppError("Active teacher profile required.", 403);
        }
        const matchingAssignments = scope.assignments.filter(
            (a) =>
                a.classId instanceof ObjectId &&
                a.classId.equals(examDoc.classId) &&
                (!(examDoc.sectionId instanceof ObjectId) ||
                    (a.sectionId instanceof ObjectId &&
                        a.sectionId.equals(examDoc.sectionId)))
        );
        if (matchingAssignments.length === 0) {
            throw new AppError(
                "You are not assigned to this exam's class or section.",
                403
            );
        }
        const assignedSubIds = new Set(
            matchingAssignments.map((a) => a.subjectId.toString())
        );
        allowedSubjects = exam.subjects.filter((s) => assignedSubIds.has(s.id));
        if (allowedSubjects.length === 0) {
            throw new AppError(
                "You are not assigned to any subject in this exam.",
                403
            );
        }
        allowedSectionIds = matchingAssignments
            .map((a) => a.sectionId)
            .filter((id): id is ObjectId => id instanceof ObjectId);
        authorizedSectionSubjectPairs = new Set(
            matchingAssignments
                .filter(
                    (a) =>
                        a.sectionId instanceof ObjectId &&
                        a.subjectId instanceof ObjectId
                )
                .map(
                    (a) =>
                        `${a.sectionId.toString()}:${a.subjectId.toString()}`
                )
        );
    }

    const studentFilter: Filter<Document> = {
        classId: examDoc.classId,
        isActive: { $ne: false },
    };
    if (examDoc.sectionId instanceof ObjectId) {
        studentFilter.sectionId = examDoc.sectionId;
    } else if (allowedSectionIds && allowedSectionIds.length > 0) {
        studentFilter.sectionId = { $in: allowedSectionIds };
    }

    const studentDocs = await getCollection(COLLECTIONS.STUDENTS)
        .find(studentFilter)
        .sort({ rollNumber: 1 })
        .toArray();

    const sUserIds = studentDocs
        .map((s) => s.userId)
        .filter((id): id is ObjectId => id instanceof ObjectId);
    const sSectionIds = studentDocs
        .map((s) => s.sectionId)
        .filter((id): id is ObjectId => id instanceof ObjectId);

    const allowedSubjectObjectIds = allowedSubjects.map((s) => new ObjectId(s.id));
    const [userDocs, sectionDocs, resultDocs] = await Promise.all([
        sUserIds.length > 0
            ? getCollection(COLLECTIONS.USERS)
                  .find({ _id: { $in: sUserIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : Promise.resolve([]),
        sSectionIds.length > 0
            ? getCollection(COLLECTIONS.SECTIONS)
                  .find({ _id: { $in: sSectionIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : Promise.resolve([]),
        getCollection(COLLECTIONS.RESULTS)
            .find({
                examId: examObjectId,
                subjectId: { $in: allowedSubjectObjectIds },
            })
            .toArray(),
    ]);

    const userMap = new Map(userDocs.map((u) => [u._id.toString(), String(u.name ?? "Student")]));
    const secMap = new Map(sectionDocs.map((s) => [s._id.toString(), String(s.name ?? "")]));
    const stuMap = new Map(studentDocs.map((s) => [s._id.toString(), s]));
    const subMap = new Map(allowedSubjects.map((s) => [s.id, s]));

    const students = studentDocs.map((s) => ({
        id: s._id.toString(),
        studentCode: String(s.studentId ?? ""),
        name: s.userId ? userMap.get(s.userId.toString()) ?? "Student" : "Student",
        rollNumber: typeof s.rollNumber === "number" ? s.rollNumber : 0,
        sectionId: s.sectionId.toString(),
        sectionName: secMap.get(s.sectionId.toString()) ?? null,
    }));

    const results: ExamResultItem[] = resultDocs
        .filter((r) => {
            const stu = stuMap.get(r.studentId.toString());
            const sub = subMap.get(r.subjectId.toString());
            if (!stu || !sub) {
                return false;
            }
            if (authorizedSectionSubjectPairs !== null) {
                if (!(stu.sectionId instanceof ObjectId)) {
                    return false;
                }
                const pairKey = `${stu.sectionId.toString()}:${r.subjectId.toString()}`;
                if (!authorizedSectionSubjectPairs.has(pairKey)) {
                    return false;
                }
            }
            return true;
        })
        .map((r) => {
            const stu = stuMap.get(r.studentId.toString())!;
            const sub = subMap.get(r.subjectId.toString())!;
            const totalMarks = typeof r.totalMarks === "number" ? r.totalMarks : exam.totalMarks;
            const passMarks = typeof r.passMarks === "number" ? r.passMarks : exam.passMarks;
            const marksObtained = typeof r.marksObtained === "number" ? r.marksObtained : 0;
            const calc = calculateGradeAndPass(marksObtained, totalMarks, passMarks);
            return {
                id: r._id.toString(),
                examId: exam.id,
                studentId: stu._id.toString(),
                studentCode: String(stu.studentId ?? ""),
                studentName: stu.userId ? userMap.get(stu.userId.toString()) ?? "Student" : "Student",
                rollNumber: typeof stu.rollNumber === "number" ? stu.rollNumber : 0,
                subjectId: sub.id,
                subjectName: sub.name,
                subjectCode: sub.code,
                marksObtained,
                totalMarks,
                passMarks,
                percentage: typeof r.percentage === "number" ? r.percentage : calc.percentage,
                grade: String(r.grade ?? calc.grade),
                isPassed: typeof r.isPassed === "boolean" ? r.isPassed : calc.isPassed,
                feedback: typeof r.feedback === "string" && r.feedback ? r.feedback : null,
                enteredAt: toIsoOrNull(r.createdAt),
                updatedAt: toIsoOrNull(r.updatedAt),
            };
        });

    return {
        exam,
        students,
        allowedSubjects,
        results,
    };
};

const validateResultEntryContext = async (
    user: AuthenticatedUser,
    examId: string,
    input: SaveResultInput
) => {
    const examObjectId = toObjectId(examId, "exam ID");
    const studentObjectId = toObjectId(input.studentId, "studentId");
    const subjectObjectId = toObjectId(input.subjectId, "subjectId");

    const [examDoc, studentDoc, subjectDoc] = await Promise.all([
        getCollection(COLLECTIONS.EXAMS).findOne({ _id: examObjectId }),
        getCollection(COLLECTIONS.STUDENTS).findOne({ _id: studentObjectId }),
        getCollection(COLLECTIONS.SUBJECTS).findOne({ _id: subjectObjectId }),
    ]);

    if (!examDoc) {
        throw new AppError("Exam not found.", 404);
    }
    if (!studentDoc || studentDoc.isActive === false) {
        throw new AppError("Active student not found.", 404);
    }
    if (!subjectDoc) {
        throw new AppError("Subject not found.", 404);
    }

    const examSubjectIds: ObjectId[] = Array.isArray(examDoc.subjectIds)
        ? examDoc.subjectIds.filter((id): id is ObjectId => id instanceof ObjectId)
        : [];
    if (!examSubjectIds.some((id) => id.equals(subjectObjectId))) {
        throw new AppError("Subject is not part of this exam.", 400);
    }

    if (
        !(studentDoc.classId instanceof ObjectId) ||
        !studentDoc.classId.equals(examDoc.classId)
    ) {
        throw new AppError(
            "Student does not belong to this exam's class.",
            400
        );
    }
    if (
        examDoc.sectionId instanceof ObjectId &&
        (!(studentDoc.sectionId instanceof ObjectId) ||
            !studentDoc.sectionId.equals(examDoc.sectionId))
    ) {
        throw new AppError(
            "Student does not belong to this exam's section.",
            400
        );
    }

    const totalMarks =
        typeof examDoc.totalMarks === "number" ? examDoc.totalMarks : 100;
    const passMarks =
        typeof examDoc.passMarks === "number" ? examDoc.passMarks : 33;

    if (input.marksObtained > totalMarks) {
        throw new AppError(
            `Obtained marks cannot exceed total marks (${totalMarks}).`,
            400
        );
    }

    if (user.role === "teacher") {
        const scope = await getTeacherAssignmentScope(user.id);
        if (!scope.active) {
            throw new AppError("Active teacher profile required.", 403);
        }
        const isAssigned = scope.assignments.some(
            (a) =>
                a.classId instanceof ObjectId &&
                a.classId.equals(studentDoc.classId) &&
                a.sectionId instanceof ObjectId &&
                a.sectionId.equals(studentDoc.sectionId) &&
                a.subjectId instanceof ObjectId &&
                a.subjectId.equals(subjectObjectId)
        );
        if (!isAssigned) {
            throw new AppError(
                "You can only enter marks for your assigned class, section, and subject.",
                403
            );
        }
    }

    return {
        examObjectId,
        studentObjectId,
        subjectObjectId,
        studentDoc,
        subjectDoc,
        totalMarks,
        passMarks,
    };
};

const buildResultResponse = async (
    resultDoc: Document,
    studentDoc: Document,
    subjectDoc: Document
): Promise<ExamResultItem> => {
    const userDoc =
        studentDoc.userId instanceof ObjectId
            ? await getCollection(COLLECTIONS.USERS).findOne(
                  { _id: studentDoc.userId },
                  { projection: { name: 1 } }
              )
            : null;
    return {
        id: resultDoc._id.toString(),
        examId: resultDoc.examId.toString(),
        studentId: studentDoc._id.toString(),
        studentCode: String(studentDoc.studentId ?? ""),
        studentName: String(userDoc?.name ?? "Student"),
        rollNumber:
            typeof studentDoc.rollNumber === "number" ? studentDoc.rollNumber : 0,
        subjectId: subjectDoc._id.toString(),
        subjectName: String(subjectDoc.name ?? ""),
        subjectCode: String(subjectDoc.code ?? ""),
        marksObtained: Number(resultDoc.marksObtained),
        totalMarks: Number(resultDoc.totalMarks),
        passMarks: Number(resultDoc.passMarks ?? 0),
        percentage: Number(resultDoc.percentage ?? 0),
        grade: String(resultDoc.grade ?? "F"),
        isPassed: Boolean(resultDoc.isPassed),
        feedback:
            typeof resultDoc.feedback === "string" && resultDoc.feedback
                ? resultDoc.feedback
                : null,
        enteredAt: toIsoOrNull(resultDoc.createdAt),
        updatedAt: toIsoOrNull(resultDoc.updatedAt),
    };
};

export const createExamResult = async (
    user: AuthenticatedUser,
    examId: string,
    input: SaveResultInput
): Promise<ExamResultItem> => {
    const ctx = await validateResultEntryContext(user, examId, input);
    const resultsCol = getCollection(COLLECTIONS.RESULTS);

    const existing = await resultsCol.findOne({
        examId: ctx.examObjectId,
        studentId: ctx.studentObjectId,
        subjectId: ctx.subjectObjectId,
    });
    if (existing) {
        throw new AppError(
            "Result already exists for this student and subject in this exam.",
            409
        );
    }

    const calc = calculateGradeAndPass(
        input.marksObtained,
        ctx.totalMarks,
        ctx.passMarks
    );
    const now = new Date();

    try {
        const res = await resultsCol.insertOne({
            examId: ctx.examObjectId,
            studentId: ctx.studentObjectId,
            subjectId: ctx.subjectObjectId,
            marksObtained: input.marksObtained,
            totalMarks: ctx.totalMarks,
            passMarks: ctx.passMarks,
            percentage: calc.percentage,
            grade: calc.grade,
            isPassed: calc.isPassed,
            feedback: input.feedback?.trim() ?? "",
            enteredBy: toObjectId(user.id, "enteredBy"),
            createdAt: now,
            updatedAt: now,
        });

        const created = await resultsCol.findOne({ _id: res.insertedId });
        return buildResultResponse(created!, ctx.studentDoc, ctx.subjectDoc);
    } catch (error) {
        if (error instanceof MongoServerError && error.code === 11000) {
            throw new AppError(
                "Result already exists for this student and subject in this exam.",
                409
            );
        }
        throw error;
    }
};

export const updateExamResult = async (
    user: AuthenticatedUser,
    examId: string,
    input: SaveResultInput
): Promise<ExamResultItem> => {
    const ctx = await validateResultEntryContext(user, examId, input);
    const resultsCol = getCollection(COLLECTIONS.RESULTS);

    const existing = await resultsCol.findOne({
        examId: ctx.examObjectId,
        studentId: ctx.studentObjectId,
        subjectId: ctx.subjectObjectId,
    });
    if (!existing) {
        throw new AppError(
            "No existing result found to update for this student and subject.",
            404
        );
    }

    const calc = calculateGradeAndPass(
        input.marksObtained,
        ctx.totalMarks,
        ctx.passMarks
    );
    const now = new Date();

    await resultsCol.updateOne(
        { _id: existing._id },
        {
            $set: {
                marksObtained: input.marksObtained,
                totalMarks: ctx.totalMarks,
                passMarks: ctx.passMarks,
                percentage: calc.percentage,
                grade: calc.grade,
                isPassed: calc.isPassed,
                feedback: input.feedback?.trim() ?? "",
                enteredBy: toObjectId(user.id, "enteredBy"),
                updatedAt: now,
            },
        }
    );

    const updated = await resultsCol.findOne({ _id: existing._id });
    return buildResultResponse(updated!, ctx.studentDoc, ctx.subjectDoc);
};

const groupPublishedResultsForStudents = async (
    students: Document[]
): Promise<PublishedExamResultGroup[]> => {
    if (students.length === 0) return [];

    const studentIds = students.map((s) => s._id as ObjectId);
    const classIds = Array.from(
        new Set(
            students
                .map((s) => s.classId)
                .filter((id): id is ObjectId => id instanceof ObjectId)
                .map((id) => id.toString())
        )
    ).map((id) => new ObjectId(id));

    const publishedExams = await getCollection(COLLECTIONS.EXAMS)
        .find({ status: "published", classId: { $in: classIds } })
        .sort({ startDate: -1 })
        .toArray();

    if (publishedExams.length === 0) return [];

    const examIds = publishedExams.map((e) => e._id as ObjectId);
    const resultDocs = await getCollection(COLLECTIONS.RESULTS)
        .find({ examId: { $in: examIds }, studentId: { $in: studentIds } })
        .toArray();

    if (resultDocs.length === 0) return [];

    const sUserIds = students
        .map((s) => s.userId)
        .filter((id): id is ObjectId => id instanceof ObjectId);
    const sSectionIds = students
        .map((s) => s.sectionId)
        .filter((id): id is ObjectId => id instanceof ObjectId);
    const rSubjectIds = Array.from(
        new Set(resultDocs.map((r) => r.subjectId.toString()))
    ).map((id) => new ObjectId(id));

    const [userDocs, classDocs, sectionDocs, subjectDocs] = await Promise.all([
        sUserIds.length > 0
            ? getCollection(COLLECTIONS.USERS)
                  .find({ _id: { $in: sUserIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : Promise.resolve([]),
        classIds.length > 0
            ? getCollection(COLLECTIONS.CLASSES)
                  .find({ _id: { $in: classIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : Promise.resolve([]),
        sSectionIds.length > 0
            ? getCollection(COLLECTIONS.SECTIONS)
                  .find({ _id: { $in: sSectionIds } }, { projection: { _id: 1, name: 1 } })
                  .toArray()
            : Promise.resolve([]),
        rSubjectIds.length > 0
            ? getCollection(COLLECTIONS.SUBJECTS)
                  .find({ _id: { $in: rSubjectIds } }, { projection: { _id: 1, name: 1, code: 1 } })
                  .toArray()
            : Promise.resolve([]),
    ]);

    const userMap = new Map(userDocs.map((u) => [u._id.toString(), String(u.name ?? "Student")]));
    const classMap = new Map(classDocs.map((c) => [c._id.toString(), String(c.name ?? "")]));
    const sectionMap = new Map(sectionDocs.map((s) => [s._id.toString(), String(s.name ?? "")]));
    const subjectMap = new Map(
        subjectDocs.map((s) => [
            s._id.toString(),
            { name: String(s.name ?? ""), code: String(s.code ?? "") },
        ])
    );

    const groups: PublishedExamResultGroup[] = [];

    for (const exam of publishedExams) {
        const examTotal = typeof exam.totalMarks === "number" ? exam.totalMarks : 100;
        const examPass = typeof exam.passMarks === "number" ? exam.passMarks : 33;

        for (const student of students) {
            const stuResults = resultDocs.filter(
                (r) =>
                    r.examId.equals(exam._id) && r.studentId.equals(student._id)
            );
            if (stuResults.length === 0) continue;

            let totalObtained = 0;
            let totalPossible = 0;
            let allPassed = true;

            const subjects = stuResults.map((r) => {
                const marks = Number(r.marksObtained ?? 0);
                const total = Number(r.totalMarks ?? examTotal);
                const pass = Number(r.passMarks ?? examPass);
                const calc = calculateGradeAndPass(marks, total, pass);
                totalObtained += marks;
                totalPossible += total;
                if (!calc.isPassed) allPassed = false;
                const sub = subjectMap.get(r.subjectId.toString());

                return {
                    subjectId: r.subjectId.toString(),
                    subjectName: sub?.name ?? "Subject",
                    subjectCode: sub?.code ?? "",
                    marksObtained: marks,
                    totalMarks: total,
                    passMarks: pass,
                    percentage: calc.percentage,
                    grade: String(r.grade ?? calc.grade),
                    isPassed: calc.isPassed,
                    feedback:
                        typeof r.feedback === "string" && r.feedback
                            ? r.feedback
                            : null,
                };
            });

            const overallCalc = calculateGradeAndPass(
                totalObtained,
                totalPossible,
                allPassed ? 0 : totalPossible + 1
            );

            groups.push({
                examId: exam._id.toString(),
                examTitle: String(exam.name ?? ""),
                examType: normalizeExamType(exam.examType),
                examDateKey: toDateKey(exam.examDateKey ?? exam.startDate),
                academicYear: String(exam.academicYear ?? ""),
                className: classMap.get(exam.classId.toString()) ?? null,
                sectionName:
                    student.sectionId instanceof ObjectId
                        ? sectionMap.get(student.sectionId.toString()) ?? null
                        : null,
                studentId: student._id.toString(),
                studentCode: String(student.studentId ?? ""),
                studentName: student.userId
                    ? userMap.get(student.userId.toString()) ?? "Student"
                    : "Student",
                totalObtained,
                totalPossible,
                overallPercentage: overallCalc.percentage,
                overallGrade: overallCalc.grade,
                overallPassed: allPassed,
                subjects,
            });
        }
    }

    return groups;
};

export const getStudentPublishedResults = async (
    userId: string
): Promise<PublishedExamResultGroup[]> => {
    const userObjectId = toObjectId(userId, "userId");
    const student = await getCollection(COLLECTIONS.STUDENTS).findOne({
        userId: userObjectId,
    });
    if (!student || student.isActive === false) {
        return [];
    }

    return groupPublishedResultsForStudents([student]);
};

export const getParentChildrenPublishedResults = async (
    userId: string,
    selectedStudentId?: string
): Promise<PublishedExamResultGroup[]> => {
    const userObjectId = toObjectId(userId, "userId");
    const parent = await getCollection(COLLECTIONS.PARENTS).findOne({
        userId: userObjectId,
    });
    if (!parent || parent.isActive === false) {
        return [];
    }

    const links = await getCollection(COLLECTIONS.PARENT_STUDENTS)
        .find({ parentId: parent._id })
        .toArray();
    const linkedIds = links
        .map((l) => l.studentId)
        .filter((id): id is ObjectId => id instanceof ObjectId);
    if (linkedIds.length === 0) return [];

    let targetStudents = await getCollection(COLLECTIONS.STUDENTS)
        .find({ _id: { $in: linkedIds }, isActive: { $ne: false } })
        .toArray();

    if (selectedStudentId) {
        const selId = toObjectId(selectedStudentId, "studentId");
        const matched = targetStudents.filter((s) => s._id.equals(selId));
        if (matched.length === 0) {
            throw new AppError(
                "You do not have permission to view results for this student.",
                403
            );
        }
        targetStudents = matched;
    }

    return groupPublishedResultsForStudents(targetStudents);
};
