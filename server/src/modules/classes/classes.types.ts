export interface ClassItem {
    id: string;
    name: string;
    academicYear: string;
    isActive: boolean;
    sectionCount: number;
    studentCount: number;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface ClassPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedClassesResult {
    classes: ClassItem[];
    academicYears: string[];
    pagination: ClassPaginationMeta;
}
