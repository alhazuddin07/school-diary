export const STUDY_PLAN_STATUSES = ["pending", "completed"] as const;

export type StudyPlanStatus = (typeof STUDY_PLAN_STATUSES)[number];

export const STUDY_PLAN_PRIORITIES = ["low", "medium", "high"] as const;

export type StudyPlanPriority = (typeof STUDY_PLAN_PRIORITIES)[number];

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

export interface StudyPlanPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface StudyPlanSummary {
    total: number;
    pending: number;
    completed: number;
}

export interface PaginatedStudyPlansResult {
    plans: StudyPlanItem[];
    summary: StudyPlanSummary;
    pagination: StudyPlanPaginationMeta;
}
