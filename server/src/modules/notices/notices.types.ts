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

export const NOTICE_AUDIENCES = [
    "all",
    "students",
    "teachers",
    "parents",
    "selected_classes",
] as const;

export type NoticeAudience = (typeof NOTICE_AUDIENCES)[number];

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

export interface NoticePaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedNoticesResult {
    notices: NoticeItem[];
    pagination: NoticePaginationMeta;
}

export interface NoticeFormOptions {
    classes: NoticeClassSummary[];
}
