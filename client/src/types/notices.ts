export const NOTICE_CATEGORIES = [
    "general",
    "academic",
    "exam",
    "event",
    "holiday",
    "urgent",
    "other",
] as const;

export type NoticeCategory = (typeof NOTICE_CATEGORIES)[number];

export const NOTICE_CATEGORY_LABELS: Record<NoticeCategory, string> = {
    general: "General",
    academic: "Academic",
    exam: "Exam",
    event: "Event",
    holiday: "Holiday",
    urgent: "Urgent",
    other: "Other",
};

export const NOTICE_AUDIENCES = [
    "all",
    "students",
    "teachers",
    "parents",
    "selected_classes",
] as const;

export type NoticeAudience = (typeof NOTICE_AUDIENCES)[number];

export const NOTICE_AUDIENCE_LABELS: Record<NoticeAudience, string> = {
    all: "Everyone",
    students: "All Students",
    teachers: "All Teachers",
    parents: "All Parents",
    selected_classes: "Selected Classes",
};

export const NOTICE_STATUSES = ["draft", "published", "archived"] as const;

export type NoticeStatus = (typeof NOTICE_STATUSES)[number];

export interface NoticeClassSummary {
    id: string;
    name: string;
    academicYear: string;
}

export interface NoticeItem {
    id: string;
    title: string;
    content: string;
    category: NoticeCategory;
    targetAudience: NoticeAudience;
    classIds: string[];
    classes: NoticeClassSummary[];
    status: NoticeStatus;
    publishAt: string | null;
    publishAtKey: string | null;
    expiryDate: string | null;
    expiryDateKey: string | null;
    isExpired: boolean;
    createdBy: string;
    createdByName: string | null;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface PaginatedNoticesResponse {
    notices: NoticeItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface NoticeFormOptions {
    classes: NoticeClassSummary[];
}

export interface CreateNoticePayload {
    title: string;
    content: string;
    category: NoticeCategory;
    targetAudience: NoticeAudience;
    classIds?: string[];
    status?: "draft" | "published";
    publishAt?: string;
    expiryDate?: string;
}

export type UpdateNoticePayload = Partial<Omit<CreateNoticePayload, "status">> & {
    status?: NoticeStatus;
};

export interface ListNoticesParams {
    search?: string;
    category?: "all" | NoticeCategory;
    targetAudience?: "all" | NoticeAudience;
    status?: "all" | NoticeStatus;
    page?: number;
    limit?: number;
    sortBy?: "publishAt" | "createdAt" | "title" | "expiryDate";
    sortOrder?: "asc" | "desc";
}
