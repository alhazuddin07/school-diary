export type HomeworkComputedStatus = "upcoming" | "overdue" | "submitted" | "pending";
export type EvaluationStatus = "pending" | "evaluated" | "returned";

export interface StudentOwnSubmission {
    id: string;
    content: string;
    submittedAt: string | null;
    updatedAt: string | null;
    marks: number | null;
    maxMarks: number | null;
    percentage: number | null;
    feedback: string | null;
    evaluationStatus: EvaluationStatus;
    evaluatedAt: string | null;
}

export interface ChildHomeworkStatus {
    studentId: string;
    studentName: string;
    studentCode: string;
    isSubmitted: boolean;
    submittedAt: string | null;
    evaluationStatus: EvaluationStatus | null;
    marks: number | null;
    maxMarks: number | null;
    percentage: number | null;
    feedback: string | null;
    evaluatedAt: string | null;
}

export interface HomeworkItem {
    id: string;
    teacherId: string;
    teacherName: string | null;
    teacherEmployeeId: string | null;
    classId: string;
    className: string | null;
    sectionId: string;
    sectionName: string | null;
    subjectId: string;
    subjectName: string | null;
    subjectCode: string | null;
    title: string;
    description: string;
    assignedDate: string;
    assignedDateKey: string;
    dueDate: string;
    dueDateKey: string;
    isOverdue: boolean;
    submissionCount: number;
    mySubmission?: StudentOwnSubmission | null;
    childSubmissions?: ChildHomeworkStatus[];
    createdAt: string | null;
    updatedAt: string | null;
}

export interface HomeworkPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedHomeworkResult {
    homework: HomeworkItem[];
    pagination: HomeworkPaginationMeta;
}

export interface HomeworkSubmissionDetail {
    id: string;
    homeworkId: string;
    studentId: string;
    studentCode: string;
    studentName: string;
    rollNumber: number;
    content: string;
    submittedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
    marks: number | null;
    maxMarks: number | null;
    percentage: number | null;
    feedback: string | null;
    evaluationStatus: EvaluationStatus;
    evaluatedBy: string | null;
    evaluatedByName: string | null;
    evaluatedAt: string | null;
}

export interface HomeworkFormOptions {
    classes: { id: string; name: string; academicYear: string }[];
    sections: { id: string; classId: string; name: string }[];
    subjects: { id: string; name: string; code: string }[];
    teachers: { id: string; name: string; employeeId: string }[];
    assignments: {
        teacherId: string;
        classId: string;
        sectionId: string;
        subjectId: string;
    }[];
    children: {
        studentId: string;
        studentCode: string;
        name: string;
        classId: string;
        sectionId: string;
        className: string | null;
        sectionName: string | null;
    }[];
}
