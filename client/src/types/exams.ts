export const EXAM_TYPES = [
    "unit_test",
    "midterm",
    "final",
    "quiz",
    "practical",
    "other",
] as const;

export type ExamType = (typeof EXAM_TYPES)[number];

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
    unit_test: "Unit Test",
    midterm: "Midterm",
    final: "Final Exam",
    quiz: "Quiz",
    practical: "Practical",
    other: "Other",
};

export const EXAM_STATUSES = ["draft", "scheduled", "published"] as const;

export type ExamStatus = (typeof EXAM_STATUSES)[number];

export interface ExamSubjectSummary {
    id: string;
    name: string;
    code: string;
}

export interface ExamItem {
    id: string;
    title: string;
    examType: ExamType;
    academicYear: string;
    classId: string;
    className: string | null;
    sectionId: string | null;
    sectionName: string | null;
    subjectIds: string[];
    subjects: ExamSubjectSummary[];
    examDate: string;
    examDateKey: string;
    totalMarks: number;
    passMarks: number;
    status: ExamStatus;
    resultsCount: number;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface PaginatedExamsResponse {
    exams: ExamItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface ExamResultItem {
    id: string;
    examId: string;
    studentId: string;
    studentCode: string;
    studentName: string;
    rollNumber: number;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    marksObtained: number;
    totalMarks: number;
    passMarks: number;
    percentage: number;
    grade: string;
    isPassed: boolean;
    feedback: string | null;
    enteredAt: string | null;
    updatedAt: string | null;
}

export interface ExamMarksSheet {
    exam: ExamItem;
    students: {
        id: string;
        studentCode: string;
        name: string;
        rollNumber: number;
        sectionId: string;
        sectionName: string | null;
    }[];
    allowedSubjects: ExamSubjectSummary[];
    results: ExamResultItem[];
}

export interface PublishedExamResultGroup {
    examId: string;
    examTitle: string;
    examType: ExamType;
    examDateKey: string;
    academicYear: string;
    className: string | null;
    sectionName: string | null;
    studentId: string;
    studentCode: string;
    studentName: string;
    totalObtained: number;
    totalPossible: number;
    overallPercentage: number;
    overallGrade: string;
    overallPassed: boolean;
    subjects: {
        subjectId: string;
        subjectName: string;
        subjectCode: string;
        marksObtained: number;
        totalMarks: number;
        passMarks: number;
        percentage: number;
        grade: string;
        isPassed: boolean;
        feedback: string | null;
    }[];
}

export interface ExamFormOptions {
    classes: { id: string; name: string; academicYear: string }[];
    sections: { id: string; classId: string; name: string }[];
    subjects: { id: string; name: string; code: string }[];
    children: {
        studentId: string;
        studentCode: string;
        name: string;
        className: string | null;
        sectionName: string | null;
    }[];
}

export interface CreateExamPayload {
    title: string;
    examType: ExamType;
    classId: string;
    sectionId?: string;
    subjectIds: string[];
    examDate: string;
    totalMarks: number;
    passMarks: number;
    status?: "draft" | "scheduled";
}

export type UpdateExamPayload = Partial<
    Omit<CreateExamPayload, "status">
> & {
    status?: ExamStatus;
};

export interface SaveResultPayload {
    studentId: string;
    subjectId: string;
    marksObtained: number;
    feedback?: string;
}

export interface ListExamsParams {
    search?: string;
    classId?: string;
    sectionId?: string;
    examType?: "all" | ExamType;
    status?: "all" | ExamStatus;
    page?: number;
    limit?: number;
    sortBy?: "examDate" | "title" | "createdAt";
    sortOrder?: "asc" | "desc";
}
