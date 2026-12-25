export interface SubjectClassSummary {
    id: string;
    name: string;
    academicYear: string;
}

export interface SubjectItem {
    id: string;
    name: string;
    code: string;
    isActive: boolean;
    classIds: string[];
    classes: SubjectClassSummary[];
    assignmentCount: number;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface SubjectPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedSubjectsResponse {
    subjects: SubjectItem[];
    pagination: SubjectPaginationMeta;
}

export interface CreateSubjectPayload {
    name: string;
    code: string;
}

export interface UpdateSubjectPayload {
    name?: string;
    code?: string;
}

export interface ListSubjectsParams {
    search?: string;
    classId?: string;
    status?: "all" | "active" | "inactive";
    page?: number;
    limit?: number;
    sortBy?: "name" | "code" | "createdAt";
    sortOrder?: "asc" | "desc";
}
