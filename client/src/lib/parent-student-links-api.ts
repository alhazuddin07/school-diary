import type {
    CreateParentStudentLinkPayload,
    ListParentStudentLinksParams,
    PaginatedParentStudentLinksResponse,
    ParentStudentLinkFormOptions,
    ParentStudentLinkItem,
    UpdateParentStudentLinkPayload,
} from "@/types/parent";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestLinkApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(
        `${baseUrl}/api/v1/parent-student-links${path}`,
        {
            credentials: "include",
            cache: "no-store",
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...options?.headers,
            },
        }
    );

    const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !payload?.success) {
        throw new Error(
            payload?.message || "Parent-student link API request failed."
        );
    }

    return payload.data as T;
}

export function fetchParentStudentLinkFormOptions(): Promise<ParentStudentLinkFormOptions> {
    return requestLinkApi<ParentStudentLinkFormOptions>("/form-options");
}

export function fetchParentStudentLinks(
    params: ListParentStudentLinksParams
): Promise<PaginatedParentStudentLinksResponse> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.set("search", params.search);
    if (params.parentId) searchParams.set("parentId", params.parentId);
    if (params.studentId) searchParams.set("studentId", params.studentId);
    if (params.relationship) {
        searchParams.set("relationship", params.relationship);
    }
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

    const queryString = searchParams.toString();
    return requestLinkApi<PaginatedParentStudentLinksResponse>(
        queryString ? `?${queryString}` : ""
    );
}

export function createParentStudentLink(
    payload: CreateParentStudentLinkPayload
): Promise<ParentStudentLinkItem> {
    return requestLinkApi<ParentStudentLinkItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateParentStudentLink(
    id: string,
    payload: UpdateParentStudentLinkPayload
): Promise<ParentStudentLinkItem> {
    return requestLinkApi<ParentStudentLinkItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function deleteParentStudentLink(id: string): Promise<void> {
    return requestLinkApi<void>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}
