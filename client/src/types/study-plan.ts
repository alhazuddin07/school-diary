export type StudyPlanStatus = "pending" | "completed";
export type StudyPlanPriority = "low" | "medium" | "high";

export interface StudyPlanItem {
    id: string;
    studentId: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    title: string;
    description: string | null;
    date: string;
    dateKey: string;
    startTime: string;
    endTime: string;
    priority: StudyPlanPriority;
    status: StudyPlanStatus;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface StudyPlanSubjectOption {
    id: string;
    name: string;
    code: string;
}

export interface StudyPlanFormOptions {
    hasProfile: boolean;
    isActive: boolean;
    subjects: StudyPlanSubjectOption[];
}

export interface StudyPlanSummary {
    total: number;
    pending: number;
    completed: number;
}

export interface StudyPlanPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedStudyPlansResponse {
    plans: StudyPlanItem[];
    summary: StudyPlanSummary;
    pagination: StudyPlanPaginationMeta;
}

export interface CreateStudyPlanPayload {
    title: string;
    subjectId: string;
    description?: string;
    date: string;
    startTime: string;
    endTime: string;
    priority: StudyPlanPriority;
}

export interface UpdateStudyPlanPayload {
    title?: string;
    subjectId?: string;
    description?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    priority?: StudyPlanPriority;
}

export interface ListStudyPlansParams {
    date?: string;
    subjectId?: string;
    status?: "all" | StudyPlanStatus;
    page?: number;
    limit?: number;
}
