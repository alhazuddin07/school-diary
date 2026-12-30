import type {
    CreateParentPayload,
    ListParentsParams,
    PaginatedParentsResponse,
    ParentDetailItem,
    ParentFormOptions,
    ParentMyChildrenResult,
    UpdateParentPayload,
} from "@/types/parent";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestParentApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/parents${path}`, {
        credentials: "include",
        cache: "no-store",
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options?.headers,
        },
    });

    const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !payload?.success || payload.data === undefined) {
        throw new Error(payload?.message || "Parent API request failed.");
    }

    return payload.data;
}

export function fetchParentFormOptions(): Promise<ParentFormOptions> {
    return requestParentApi<ParentFormOptions>("/form-options");
}

export function fetchParents(
    params: ListParentsParams
): Promise<PaginatedParentsResponse> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.set("search", params.search);
    if (params.status) searchParams.set("status", params.status);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

    const queryString = searchParams.toString();
    return requestParentApi<PaginatedParentsResponse>(
        queryString ? `?${queryString}` : ""
    );
}

export function fetchParentById(id: string): Promise<ParentDetailItem> {
    return requestParentApi<ParentDetailItem>(`/${encodeURIComponent(id)}`);
}

export function createParent(
    payload: CreateParentPayload
): Promise<ParentDetailItem> {
    return requestParentApi<ParentDetailItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateParent(
    id: string,
    payload: UpdateParentPayload
): Promise<ParentDetailItem> {
    return requestParentApi<ParentDetailItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function updateParentStatus(
    id: string,
    isActive: boolean
): Promise<ParentDetailItem> {
    return requestParentApi<ParentDetailItem>(
        `/${encodeURIComponent(id)}/status`,
        {
            method: "PATCH",
            body: JSON.stringify({ isActive }),
        }
    );
}

export function fetchMyChildren(): Promise<ParentMyChildrenResult> {
    return requestParentApi<ParentMyChildrenResult>("/my-children");
}
