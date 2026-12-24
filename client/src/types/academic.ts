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

export interface AcademicPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedClassesResponse {
    classes: ClassItem[];
    academicYears: string[];
    pagination: AcademicPaginationMeta;
}

export interface CreateClassPayload {
    name: string;
    academicYear: string;
}

export interface UpdateClassPayload {
    name?: string;
    academicYear?: string;
}

export interface ListClassesParams {
    search?: string;
    academicYear?: string;
    status?: "all" | "active" | "inactive";
    page?: number;
    limit?: number;
    sortBy?: "name" | "academicYear" | "createdAt";
    sortOrder?: "asc" | "desc";
}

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

export interface PaginatedSectionsResponse {
    sections: SectionItem[];
    pagination: AcademicPaginationMeta;
}

export interface CreateSectionPayload {
    classId: string;
    name: string;
}

export interface UpdateSectionPayload {
    classId?: string;
    name?: string;
}

export interface ListSectionsParams {
    search?: string;
    classId?: string;
    status?: "all" | "active" | "inactive";
    page?: number;
    limit?: number;
    sortBy?: "name" | "className" | "createdAt";
    sortOrder?: "asc" | "desc";
}
