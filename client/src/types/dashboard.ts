import type { ChildHomeworkStatus } from "./homework";

export const USER_ROLES = [
    "admin",
    "teacher",
    "student",
    "parent",
    "activityCoordinator",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
    admin: "Administrator",
    teacher: "Teacher",
    student: "Student",
    parent: "Parent",
    activityCoordinator: "Activity Coordinator",
};

export const isUserRole = (value: unknown): value is UserRole => {
    return (
        typeof value === "string" &&
        (USER_ROLES as readonly string[]).includes(value)
    );
};

export interface AttendanceSummary {
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
}

export interface NoticeDashboardItem {
    id: string;
    title: string;
    content: string;
    category: string;
    targetAudience: string;
    publishAt: string | null;
    expiryDate: string | null;
    createdAt: string;
}

export interface ActivityItem {
    id: string;
    title: string;
    description: string;
    date: string;
    location: string;
    activityType?: string;
    startTime?: string;
    endTime?: string;
    timeClassification?: "upcoming" | "ongoing" | "ended";
    targetAudience: string;
    status: string;
}

export interface DiaryEntryItem {
    id: string;
    title: string;
    content: string;
    date: string;
    className: string | null;
    sectionName: string | null;
    subjectName: string | null;
    teacherName?: string | null;
    classwork?: string | null;
    homeworkInstructions?: string | null;
    childNames?: string[];
}

export interface StudentProfileSummary {
    studentId: string;
    studentCode: string;
    name: string;
    rollNumber: number;
    className: string | null;
    sectionName: string | null;
}

export interface StudentAttendanceItem {
    id: string;
    date: string;
    status: "present" | "absent" | "late" | "excused";
    remarks: string | null;
}

export interface StudentHomeworkStats {
    pending: number;
    submitted: number;
    evaluated: number;
    returned: number;
}

export interface StudentHomeworkDashboardItem {
    id: string;
    title: string;
    description: string;
    dueDate: string;
    dueDateKey: string;
    isOverdue: boolean;
    subjectName: string | null;
    className: string | null;
    sectionName: string | null;
    isSubmitted: boolean;
    evaluationStatus: "pending" | "evaluated" | "returned" | null;
    marks: number | null;
    maxMarks: number | null;
    percentage: number | null;
    feedback: string | null;
}

export interface HomeworkItem {
    id: string;
    title: string;
    description: string;
    dueDate: string;
    className: string | null;
    sectionName: string | null;
    subjectName: string | null;
    isSubmitted?: boolean;
    childSubmissions?: ChildHomeworkStatus[];
    childNames?: string[];
}

export interface DashboardTimetableItem {
    id: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    subjectName: string | null;
    className: string | null;
    sectionName: string | null;
    teacherName: string | null;
    room: string | null;
    childNames?: string[];
}

export interface ExamItem {
    id: string;
    name: string;
    academicYear: string;
    startDate: string;
    endDate: string;
    className: string | null;
    sectionName?: string | null;
    subjectNames?: string[];
    childNames?: string[];
}

export interface DashboardPublishedResultItem {
    examId: string;
    examTitle: string;
    examDate: string;
    studentId: string;
    studentName: string;
    totalObtained: number;
    totalPossible: number;
    overallPercentage: number;
    overallGrade: string;
    overallPassed: boolean;
}

export interface AssignedClassItem {
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
}

export interface AssignedSubjectItem {
    subjectId: string;
    name: string;
    code: string;
}

export interface LinkedChildItem {
    studentId: string;
    studentCode: string;
    name: string;
    className: string | null;
    sectionName: string | null;
    rollNumber: number;
    relationship?: string;
    isPrimary?: boolean;
    isEmergencyContact?: boolean;
}

export interface AdminCountBreakdown {
    total: number;
    active: number;
    inactive: number;
}

export interface AdminClassAttendanceItem {
    classId: string;
    className: string;
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
    percentage: number;
}

export interface AdminRecentAttendanceItem {
    id: string;
    studentName: string;
    studentCode: string;
    className: string | null;
    sectionName: string | null;
    date: string;
    // Recognized statuses pass through exactly; unknown stored values are
    // preserved as-is and missing/invalid ones become "unknown".
    status: string;
}

export interface AdminRecentStudentItem {
    id: string;
    studentCode: string;
    name: string;
    className: string | null;
    sectionName: string | null;
    isActive: boolean;
    createdAt: string;
}

export interface AdminRecentTeacherItem {
    id: string;
    employeeId: string;
    name: string;
    designation: string | null;
    isActive: boolean;
    createdAt: string;
}

export interface AdminRecentSubmissionItem {
    id: string;
    homeworkTitle: string;
    studentName: string;
    evaluationStatus: "pending" | "evaluated" | "returned";
    marks: number | null;
    maxMarks: number | null;
    submittedAt: string;
    evaluatedAt: string | null;
}

export interface AdminRecentParentLinkItem {
    id: string;
    parentName: string;
    studentName: string;
    relationship: string;
    createdAt: string;
}

export interface AdminDashboardData {
    role: "admin";
    totalStudents: number;
    totalTeachers: number;
    totalParents: number;
    totalClasses: number;
    studentsStats: AdminCountBreakdown;
    teachersStats: AdminCountBreakdown;
    parentsStats: AdminCountBreakdown & { linksCount: number };
    academicsStats: {
        classes: number;
        activeClasses: number;
        sections: number;
        activeSections: number;
        subjects: number;
        activeSubjects: number;
    };
    usersStats: AdminCountBreakdown;
    attendanceOverview: {
        summary: AttendanceSummary;
        percentage: number | null;
    };
    todayAttendance: {
        summary: AttendanceSummary;
        percentage: number | null;
    };
    classAttendance: AdminClassAttendanceItem[];
    recentAttendance: AdminRecentAttendanceItem[];
    homeworkStats: {
        totalHomework: number;
        totalSubmissions: number;
        pendingEvaluation: number;
        evaluated: number;
        returned: number;
    };
    examStats: {
        total: number;
        draft: number;
        scheduled: number;
        published: number;
        upcoming: number;
    };
    recentStudents: AdminRecentStudentItem[];
    recentTeachers: AdminRecentTeacherItem[];
    recentDiaryEntries: DiaryEntryItem[];
    recentHomework: HomeworkItem[];
    recentSubmissions: AdminRecentSubmissionItem[];
    recentParentLinks: AdminRecentParentLinkItem[];
    recentActivities: ActivityItem[];
    recentNotices: NoticeDashboardItem[];
}

export interface TeacherAssignmentDetailItem {
    id: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    classIsActive: boolean;
    sectionIsActive: boolean;
    subjectIsActive: boolean;
}

export interface TeacherStudentItem {
    studentId: string;
    studentCode: string;
    name: string;
    rollNumber: number;
    className: string | null;
    sectionName: string | null;
}

export interface TeacherDashboardData {
    role: "teacher";
    hasProfile: boolean;
    isActive: boolean;
    assignedClassesCount: number;
    assignedSectionsCount: number;
    assignedSubjectsCount: number;
    totalStudents: number;
    assignedClasses: AssignedClassItem[];
    assignedSubjects: AssignedSubjectItem[];
    teachingAssignments: TeacherAssignmentDetailItem[];
    students: TeacherStudentItem[];
    attendanceSummary: AttendanceSummary;
    todayAttendanceSummary: AttendanceSummary;
    recentDiaryEntries: DiaryEntryItem[];
    upcomingHomework: (HomeworkItem & { submissionCount?: number })[];
    upcomingHomeworkCount: number;
    upcomingExams: ExamItem[];
    publishedActivities: ActivityItem[];
    recentNotices: NoticeDashboardItem[];
    todayTimetable: DashboardTimetableItem[];
}

export interface StudentDashboardData {
    role: "student";
    hasProfile: boolean;
    isActive: boolean;
    profile: StudentProfileSummary | null;
    attendanceSummary: AttendanceSummary;
    attendancePercentage: number | null;
    recentAttendance: StudentAttendanceItem[];
    homeworkStats: StudentHomeworkStats;
    homeworkItems: StudentHomeworkDashboardItem[];
    recentDiaryEntries: DiaryEntryItem[];
    upcomingHomework: HomeworkItem[];
    upcomingExams: ExamItem[];
    subjects: AssignedSubjectItem[];
    publishedActivities: ActivityItem[];
    recentNotices: NoticeDashboardItem[];
    recentPublishedResults: DashboardPublishedResultItem[];
    todayTimetable: DashboardTimetableItem[];
}

export interface ParentDashboardData {
    role: "parent";
    hasProfile: boolean;
    isActive: boolean;
    selectedStudentId: string | null;
    inactiveLinkedCount: number;
    linkedChildren: LinkedChildItem[];
    attendanceSummary: AttendanceSummary;
    recentDiaryEntries: DiaryEntryItem[];
    upcomingHomework: HomeworkItem[];
    upcomingExams: ExamItem[];
    publishedActivities: ActivityItem[];
    recentNotices: NoticeDashboardItem[];
    recentPublishedResults: DashboardPublishedResultItem[];
    todayTimetable: DashboardTimetableItem[];
}

export interface ActivityCoordinatorDashboardData {
    role: "activityCoordinator";
    totalActivities: number;
    draftActivities: number;
    publishedActivities: number;
    upcomingActivitiesCount: number;
    ongoingActivitiesCount: number;
    completedActivitiesCount: number;
    cancelledActivitiesCount: number;
    pastPublishedActivitiesCount: number;
    unknownStatusActivitiesCount: number;
    registeredParticipantsCount: number;
    attendedParticipantsCount: number;
    absentParticipantsCount: number;
    recentlyCreatedActivities: ActivityItem[];
    upcomingActivities: ActivityItem[];
    recentNotices: NoticeDashboardItem[];
}

export type DashboardData =
    | AdminDashboardData
    | TeacherDashboardData
    | StudentDashboardData
    | ParentDashboardData
    | ActivityCoordinatorDashboardData;
