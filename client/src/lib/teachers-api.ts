import type {
    CreateTeacherPayload,
    ListTeachersParams,
    PaginatedTeachersResponse,
    TeacherDetailItem,
    TeacherFormOptions,
    TeacherMyClassesResult,
    UpdateTeacherPayload,
} from "@/types/teacher";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestTeacherApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/teachers${path}`, {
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
        throw new Error(payload?.message || "Teacher API request failed.");
    }

    return payload.data;
}

export function fetchTeacherFormOptions(): Promise<TeacherFormOptions> {
    return requestTeacherApi<TeacherFormOptions>("/form-options");
}

export function fetchTeachers(
    params: ListTeachersParams
): Promise<PaginatedTeachersResponse> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.set("search", params.search);
    if (params.status) searchParams.set("status", params.status);
    if (params.employmentStatus) {
        searchParams.set("employmentStatus", params.employmentStatus);
    }
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

    const queryString = searchParams.toString();
    return requestTeacherApi<PaginatedTeachersResponse>(
        queryString ? `?${queryString}` : ""
    );
}

export function fetchTeacherById(id: string): Promise<TeacherDetailItem> {
    return requestTeacherApi<TeacherDetailItem>(`/${encodeURIComponent(id)}`);
}

export function createTeacher(
    payload: CreateTeacherPayload
): Promise<TeacherDetailItem> {
    return requestTeacherApi<TeacherDetailItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateTeacher(
    id: string,
    payload: UpdateTeacherPayload
): Promise<TeacherDetailItem> {
    return requestTeacherApi<TeacherDetailItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function updateTeacherStatus(
    id: string,
    isActive: boolean
): Promise<TeacherDetailItem> {
    return requestTeacherApi<TeacherDetailItem>(
        `/${encodeURIComponent(id)}/status`,
        {
            method: "PATCH",
            body: JSON.stringify({ isActive }),
        }
    );
}

export function fetchMyClasses(): Promise<TeacherMyClassesResult> {
    return requestTeacherApi<TeacherMyClassesResult>("/my-classes");
}
