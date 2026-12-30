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

export interface PaginatedParentsResult {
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

export interface ParentMyChildrenResult {
    hasProfile: boolean;
    isActive: boolean;
    children: LinkedChildSummary[];
}
