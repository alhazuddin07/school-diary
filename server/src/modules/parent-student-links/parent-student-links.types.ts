export type ParentRelationship = "father" | "mother" | "guardian" | "other";

export interface ParentStudentLinkItem {
    id: string;
    parentId: string;
    parentName: string | null;
    parentEmail: string | null;
    parentPhone: string | null;
    parentIsActive: boolean;
    studentId: string;
    studentCode: string | null;
    studentName: string | null;
    className: string | null;
    sectionName: string | null;
    rollNumber: number;
    studentIsActive: boolean;
    relationship: ParentRelationship;
    isPrimary: boolean;
    isEmergencyContact: boolean;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface LinkPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedParentStudentLinksResult {
    links: ParentStudentLinkItem[];
    pagination: LinkPaginationMeta;
}

export interface LinkParentOption {
    id: string;
    name: string;
    email: string;
    phoneNumber: string | null;
}

export interface LinkStudentOption {
    id: string;
    studentCode: string;
    name: string;
    className: string | null;
    sectionName: string | null;
}

export interface ParentStudentLinkFormOptions {
    parents: LinkParentOption[];
    students: LinkStudentOption[];
}
