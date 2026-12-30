export const LEAVE_STATUSES = ["pending", "approved", "rejected"] as const;

export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export interface LeaveApplicationItem {
    id: string;
    studentId: string;
    studentCode: string;
    studentName: string;
    className: string | null;
    sectionName: string | null;
    rollNumber: number;
    submittedBy: string;
    submittedByName: string | null;
    startDate: string;
    endDate: string;
    startDateKey: string;
    endDateKey: string;
    reason: string;
    description: string | null;
    status: LeaveStatus;
    reviewedBy: string | null;
    reviewedByName: string | null;
    reviewerRemarks: string | null;
    reviewedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface LeavePaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedLeaveApplicationsResult {
    applications: LeaveApplicationItem[];
    pagination: LeavePaginationMeta;
}
