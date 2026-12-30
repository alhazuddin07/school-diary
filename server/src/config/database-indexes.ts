
import { getDatabase } from "./database.js";
import { COLLECTIONS } from "./collections.js";

export const createDatabaseIndexes = async (): Promise<void> => {
    const db = getDatabase();

    try {
        // Students
        await db.collection(COLLECTIONS.STUDENTS).createIndexes([
            { key: { userId: 1 } },
            { key: { studentId: 1 } },
            { key: { classId: 1, sectionId: 1 } },
            { key: { classId: 1, sectionId: 1, rollNumber: 1 } },
        ]);

        // Parents
        await db.collection(COLLECTIONS.PARENTS).createIndexes([
            { key: { userId: 1 }, unique: true },
        ]);

        // Parent-Student relationships
        const parentStudentsCol = db.collection(COLLECTIONS.PARENT_STUDENTS);
        const existingParentLinkIndexes = await parentStudentsCol.indexes();
        const nonUniqueCompound = existingParentLinkIndexes.find(
            (idx) => idx.name === "parentId_1_studentId_1" && idx.unique !== true
        );
        if (nonUniqueCompound) {
            await parentStudentsCol.dropIndex("parentId_1_studentId_1");
        }
        await parentStudentsCol.createIndexes([
            { key: { parentId: 1 } },
            { key: { studentId: 1 } },
            { key: { parentId: 1, studentId: 1 }, unique: true },
        ]);

        // Classes and sections
        await db.collection(COLLECTIONS.CLASSES).createIndexes([
            { key: { name: 1 } },
            { key: { name: 1, academicYear: 1 } },
        ]);

        await db.collection(COLLECTIONS.SECTIONS).createIndexes([
            { key: { classId: 1 } },
            { key: { classId: 1, name: 1 } },
        ]);

        // Subjects
        await db.collection(COLLECTIONS.SUBJECTS).createIndexes([
            {
                key: { normalizedName: 1 },
                unique: true,
                partialFilterExpression: {
                    normalizedName: { $type: "string" },
                },
            },
            {
                key: { normalizedCode: 1 },
                unique: true,
                partialFilterExpression: {
                    normalizedCode: { $type: "string" },
                },
            },
            { key: { code: 1 } },
            { key: { classIds: 1 } },
        ]);

        // Teachers
        await db.collection(COLLECTIONS.TEACHERS).createIndexes([
            { key: { userId: 1 }, unique: true },
            {
                key: { normalizedEmployeeId: 1 },
                unique: true,
                partialFilterExpression: {
                    normalizedEmployeeId: { $type: "string" },
                },
            },
            { key: { employeeId: 1 } },
        ]);

        // Teacher assignments
        await db.collection(COLLECTIONS.TEACHER_ASSIGNMENTS).createIndexes([
            { key: { teacherId: 1 } },
            { key: { classId: 1, sectionId: 1, subjectId: 1 } },
            {
                key: { teacherId: 1, classId: 1, sectionId: 1, subjectId: 1 },
                unique: true,
            },
        ]);

        // Daily diaries
        await db.collection(COLLECTIONS.DAILY_DIARIES).createIndexes([
            { key: { classId: 1, date: -1 } },
            { key: { classId: 1, sectionId: 1, date: -1 } },
            { key: { subjectId: 1, date: -1 } },
            { key: { teacherId: 1, date: -1 } },
            { key: { createdBy: 1, date: -1 } },
        ]);

        // Attendance
        await db.collection(COLLECTIONS.ATTENDANCE).createIndexes([
            { key: { studentId: 1, date: -1 } },
            { key: { classId: 1, date: -1 } },
            { key: { classId: 1, sectionId: 1, date: -1 } },
            {
                key: { studentId: 1, dateKey: 1 },
                unique: true,
                partialFilterExpression: {
                    dateKey: { $type: "string" },
                },
            },
        ]);

        // Leave applications
        await db.collection(COLLECTIONS.LEAVE_APPLICATIONS).createIndexes([
            { key: { studentId: 1, createdAt: -1 } },
            { key: { status: 1, createdAt: -1 } },
        ]);

        // Homework
        await db.collection(COLLECTIONS.HOMEWORK).createIndexes([
            { key: { classId: 1, dueDate: 1 } },
            { key: { classId: 1, sectionId: 1, dueDate: 1 } },
            { key: { teacherId: 1, createdAt: -1 } },
        ]);

        // Homework submissions
        await db.collection(COLLECTIONS.HOMEWORK_SUBMISSIONS).createIndexes([
            { key: { homeworkId: 1 } },
            { key: { studentId: 1, homeworkId: 1 } },
            { key: { homeworkId: 1, studentId: 1 }, unique: true },
        ]);

        // Study plans
        await db.collection(COLLECTIONS.STUDY_PLANS).createIndexes([
            { key: { studentId: 1, date: 1 } },
            { key: { studentId: 1, status: 1, date: 1 } },
            { key: { studentId: 1, subjectId: 1, date: 1 } },
        ]);

        // Exams and results
        await db.collection(COLLECTIONS.EXAMS).createIndexes([
            { key: { classId: 1, startDate: 1 } },
            { key: { status: 1, startDate: 1 } },
        ]);

        await db.collection(COLLECTIONS.RESULTS).createIndexes([
            { key: { examId: 1, studentId: 1, subjectId: 1 }, unique: true },
            { key: { studentId: 1, examId: 1 } },
            { key: { examId: 1 } },
        ]);

        // Activities
        await db.collection(COLLECTIONS.ACTIVITIES).createIndexes([
            { key: { date: 1, status: 1 } },
            { key: { coordinatorId: 1, createdAt: -1 } },
            { key: { createdBy: 1, createdAt: -1 } },
            { key: { status: 1, targetAudience: 1, date: 1 } },
            { key: { classIds: 1 } },
        ]);

        await db.collection(COLLECTIONS.ACTIVITY_PARTICIPANTS).createIndexes([
            { key: { activityId: 1, studentId: 1 }, unique: true },
            { key: { activityId: 1, status: 1 } },
            { key: { studentId: 1, status: 1 } },
        ]);

        // Notices
        await db.collection(COLLECTIONS.NOTICES).createIndexes([
            { key: { status: 1, targetAudience: 1, publishAt: -1 } },
            { key: { createdBy: 1, createdAt: -1 } },
            { key: { expiryDate: 1 } },
            { key: { classIds: 1 } },
        ]);

        // Timetables
        await db.collection(COLLECTIONS.TIMETABLES).createIndexes([
            {
                key: { classId: 1, sectionId: 1, dayOfWeek: 1, startTime: 1 },
                unique: true,
            },
            {
                key: { teacherId: 1, dayOfWeek: 1, startTime: 1 },
                unique: true,
            },
        ]);

        // Notifications
        await db.collection(COLLECTIONS.NOTIFICATIONS).createIndexes([
            { key: { userId: 1, createdAt: -1 } },
        ]);

        // School settings
        await db.collection(COLLECTIONS.SCHOOL_SETTINGS).createIndexes([
            { key: { key: 1 }, unique: true },
        ]);

        console.log("MongoDB indexes created successfully.");
    } catch (error) {
        console.error("Failed to create MongoDB indexes:", error);
        throw error;
    }
};
