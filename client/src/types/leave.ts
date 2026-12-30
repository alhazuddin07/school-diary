export type LeaveStatus = "pending" | "approved" | "rejected";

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

export interface PaginatedLeaveApplicationsResponse {
    applications: LeaveApplicationItem[];
    pagination: LeavePaginationMeta;
}

export interface CreateLeaveApplicationPayload {
    studentId?: string;
    startDate: string;
    endDate: string;
    reason: string;
    description?: string;
}

export interface ListLeaveApplicationsParams {
    studentId?: string;
    status?: "all" | LeaveStatus;
    page?: number;
    limit?: number;
}

export interface ReviewLeaveApplicationPayload {
    status: "approved" | "rejected";
    reviewerRemarks?: string;
}
