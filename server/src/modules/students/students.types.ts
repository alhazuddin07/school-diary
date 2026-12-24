export interface StudentListItem {
    id: string;
    userId: string;
    name: string;
    email: string;
    studentId: string;
    classId: string;
    className: string | null;
    sectionId: string;
    sectionName: string | null;
    rollNumber: number;
    dateOfBirth: string | null;
    gender: string | null;
    address: string | null;
    admissionDate: string | null;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface StudentPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedStudentsResult {
    students: StudentListItem[];
    pagination: StudentPaginationMeta;
}

export interface StudentUserOption {
    id: string;
    name: string;
    email: string;
    hasProfile: boolean;
}

export interface ClassOption {
    id: string;
    name: string;
    academicYear: string;
    isActive: boolean;
}

export interface SectionOption {
    id: string;
    classId: string;
    name: string;
    isActive: boolean;
}

export interface StudentFormOptions {
    studentUsers: StudentUserOption[];
    classes: ClassOption[];
    sections: SectionOption[];
}
