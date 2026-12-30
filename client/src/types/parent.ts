export type ParentRelationship = "father" | "mother" | "guardian" | "other";

export interface LinkedChildSummary {
    linkId: string;
    studentId: string;
    studentCode: string;
    name: string;
    className: string | null;
    sectionName: string | null;
    rollNumber: number;
    relationship: ParentRelationship;
    isPrimary: boolean;
    isEmergencyContact: boolean;
    studentIsActive: boolean;
}

export interface ParentItem {
    id: string;
    userId: string;
    name: string;
    email: string;
    phoneNumber: string | null;
    address: string | null;
    occupation: string | null;
    isActive: boolean;
    linkedChildrenCount: number;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface ParentDetailItem extends ParentItem {
    linkedChildren: LinkedChildSummary[];
}

export interface ParentPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedParentsResponse {
    parents: ParentItem[];
    pagination: ParentPaginationMeta;
}

export interface ParentUserOption {
    id: string;
    name: string;
    email: string;
}

export interface ParentFormOptions {
    parentUsers: ParentUserOption[];
}

export interface CreateParentPayload {
    userId: string;
    phoneNumber: string;
    address: string;
    occupation?: string;
}

export interface UpdateParentPayload {
    phoneNumber?: string;
    address?: string;
    occupation?: string;
}

export interface ListParentsParams {
    search?: string;
    status?: "all" | "active" | "inactive";
    page?: number;
    limit?: number;
    sortBy?: "name" | "createdAt";
    sortOrder?: "asc" | "desc";
}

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

export interface PaginatedParentStudentLinksResponse {
    links: ParentStudentLinkItem[];
    pagination: ParentPaginationMeta;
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

export interface CreateParentStudentLinkPayload {
    parentId: string;
    studentId: string;
    relationship: ParentRelationship;
    isPrimary: boolean;
    isEmergencyContact: boolean;
}

export interface UpdateParentStudentLinkPayload {
    relationship?: ParentRelationship;
    isPrimary?: boolean;
    isEmergencyContact?: boolean;
}

export interface ListParentStudentLinksParams {
    search?: string;
    parentId?: string;
    studentId?: string;
    relationship?: "all" | ParentRelationship;
    page?: number;
    limit?: number;
    sortBy?: "createdAt" | "parentName" | "studentName";
    sortOrder?: "asc" | "desc";
}

export interface ParentMyChildrenResult {
    hasProfile: boolean;
    isActive: boolean;
    children: LinkedChildSummary[];
}
