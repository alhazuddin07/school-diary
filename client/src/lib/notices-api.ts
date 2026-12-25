import type {
    CreateNoticePayload,
    ListNoticesParams,
    NoticeFormOptions,
    NoticeItem,
    PaginatedNoticesResponse,
    UpdateNoticePayload,
} from "@/types/notices";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestNoticesApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/notices${path}`, {
        credentials: "include",
        cache: "no-store",
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options?.headers,
        },
    });

    const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || "Notices API request failed.");
    }

    return payload.data as T;
}

export function fetchNoticeFormOptions(): Promise<NoticeFormOptions> {
    return requestNoticesApi<NoticeFormOptions>("/form-options");
}

export function fetchNoticesList(
    params: ListNoticesParams
): Promise<PaginatedNoticesResponse> {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.category) sp.set("category", params.category);
    if (params.targetAudience) sp.set("targetAudience", params.targetAudience);
    if (params.status) sp.set("status", params.status);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.sortBy) sp.set("sortBy", params.sortBy);
    if (params.sortOrder) sp.set("sortOrder", params.sortOrder);

    const qs = sp.toString();
    return requestNoticesApi<PaginatedNoticesResponse>(qs ? `?${qs}` : "");
}

export function createNotice(payload: CreateNoticePayload): Promise<NoticeItem> {
    return requestNoticesApi<NoticeItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateNotice(
    id: string,
    payload: UpdateNoticePayload
): Promise<NoticeItem> {
    return requestNoticesApi<NoticeItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function publishNotice(id: string): Promise<NoticeItem> {
    return requestNoticesApi<NoticeItem>(`/${encodeURIComponent(id)}/publish`, {
        method: "PATCH",
    });
}

export function archiveNotice(id: string): Promise<NoticeItem> {
    return requestNoticesApi<NoticeItem>(`/${encodeURIComponent(id)}/archive`, {
        method: "PATCH",
    });
}

export function deleteNotice(id: string): Promise<void> {
    return requestNoticesApi<void>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}
