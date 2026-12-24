export interface SubjectItem {
    id: string;
    name: string;
    code: string;
    isActive: boolean;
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

export interface PaginatedSubjectsResult {
    subjects: SubjectItem[];
    pagination: SubjectPaginationMeta;
}
