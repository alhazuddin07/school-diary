export interface SectionItem {
    id: string;
    classId: string;
    className: string | null;
    academicYear: string | null;
    name: string;
    isActive: boolean;
    studentCount: number;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface SectionPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedSectionsResult {
    sections: SectionItem[];
    pagination: SectionPaginationMeta;
}
