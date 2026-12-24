import type {
    ClassItem,
    CreateClassPayload,
    ListClassesParams,
    PaginatedClassesResponse,
    UpdateClassPayload,
} from "@/types/academic";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestClassApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/classes${path}`, {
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
        throw new Error(payload?.message || "Class API request failed.");
    }

    return payload.data;
}

export function fetchClasses(
    params: ListClassesParams
): Promise<PaginatedClassesResponse> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.set("search", params.search);
    if (params.academicYear) searchParams.set("academicYear", params.academicYear);
    if (params.status) searchParams.set("status", params.status);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

    const queryString = searchParams.toString();
    return requestClassApi<PaginatedClassesResponse>(
        queryString ? `?${queryString}` : ""
    );
}

export function createClass(payload: CreateClassPayload): Promise<ClassItem> {
    return requestClassApi<ClassItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateClass(
    id: string,
    payload: UpdateClassPayload
): Promise<ClassItem> {
    return requestClassApi<ClassItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function updateClassStatus(
    id: string,
    isActive: boolean
): Promise<ClassItem> {
    return requestClassApi<ClassItem>(`/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
    });
}
