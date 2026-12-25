import type {
    CreateSubjectPayload,
    ListSubjectsParams,
    PaginatedSubjectsResponse,
    SubjectItem,
    UpdateSubjectPayload,
} from "@/types/subject";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestSubjectApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/subjects${path}`, {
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
        throw new Error(payload?.message || "Subject API request failed.");
    }

    return payload.data;
}

export function fetchSubjects(
    params: ListSubjectsParams
): Promise<PaginatedSubjectsResponse> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.set("search", params.search);
    if (params.classId) searchParams.set("classId", params.classId);
    if (params.status) searchParams.set("status", params.status);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

    const queryString = searchParams.toString();
    return requestSubjectApi<PaginatedSubjectsResponse>(
        queryString ? `?${queryString}` : ""
    );
}

export function fetchSubjectById(id: string): Promise<SubjectItem> {
    return requestSubjectApi<SubjectItem>(`/${encodeURIComponent(id)}`);
}

export function createSubject(
    payload: CreateSubjectPayload
): Promise<SubjectItem> {
    return requestSubjectApi<SubjectItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateSubject(
    id: string,
    payload: UpdateSubjectPayload
): Promise<SubjectItem> {
    return requestSubjectApi<SubjectItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function updateSubjectStatus(
    id: string,
    isActive: boolean
): Promise<SubjectItem> {
    return requestSubjectApi<SubjectItem>(`/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
    });
}

export function assignSubjectClasses(
    id: string,
    classIds: string[]
): Promise<SubjectItem> {
    return requestSubjectApi<SubjectItem>(
        `/${encodeURIComponent(id)}/classes`,
        {
            method: "PATCH",
            body: JSON.stringify({ classIds }),
        }
    );
}

export function deleteSubject(id: string): Promise<{ id: string }> {
    return requestSubjectApi<{ id: string }>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}
