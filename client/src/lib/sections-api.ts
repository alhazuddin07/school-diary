import type {
    CreateSectionPayload,
    ListSectionsParams,
    PaginatedSectionsResponse,
    SectionItem,
    UpdateSectionPayload,
} from "@/types/academic";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestSectionApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/sections${path}`, {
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
        throw new Error(payload?.message || "Section API request failed.");
    }

    return payload.data;
}

export function fetchSections(
    params: ListSectionsParams
): Promise<PaginatedSectionsResponse> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.set("search", params.search);
    if (params.classId) searchParams.set("classId", params.classId);
    if (params.status) searchParams.set("status", params.status);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

    const queryString = searchParams.toString();
    return requestSectionApi<PaginatedSectionsResponse>(
        queryString ? `?${queryString}` : ""
    );
}

export function createSection(
    payload: CreateSectionPayload
): Promise<SectionItem> {
    return requestSectionApi<SectionItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateSection(
    id: string,
    payload: UpdateSectionPayload
): Promise<SectionItem> {
    return requestSectionApi<SectionItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function updateSectionStatus(
    id: string,
    isActive: boolean
): Promise<SectionItem> {
    return requestSectionApi<SectionItem>(`/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
    });
}
