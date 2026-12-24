import type {
    CreateStudentPayload,
    ListStudentsParams,
    PaginatedStudentsResponse,
    StudentFormOptions,
    StudentItem,
    UpdateStudentPayload,
} from "@/types/student";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestStudentApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/students${path}`, {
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
        throw new Error(payload?.message || "Student API request failed.");
    }

    return payload.data;
}

export function fetchStudentFormOptions(): Promise<StudentFormOptions> {
    return requestStudentApi<StudentFormOptions>("/form-options");
}

export function fetchStudents(
    params: ListStudentsParams
): Promise<PaginatedStudentsResponse> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.set("search", params.search);
    if (params.classId) searchParams.set("classId", params.classId);
    if (params.sectionId) searchParams.set("sectionId", params.sectionId);
    if (params.status) searchParams.set("status", params.status);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

    const queryString = searchParams.toString();
    return requestStudentApi<PaginatedStudentsResponse>(
        queryString ? `?${queryString}` : ""
    );
}

export function fetchStudentById(id: string): Promise<StudentItem> {
    return requestStudentApi<StudentItem>(`/${encodeURIComponent(id)}`);
}

export function createStudent(
    payload: CreateStudentPayload
): Promise<StudentItem> {
    return requestStudentApi<StudentItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateStudent(
    id: string,
    payload: UpdateStudentPayload
): Promise<StudentItem> {
    return requestStudentApi<StudentItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function updateStudentStatus(
    id: string,
    isActive: boolean
): Promise<StudentItem> {
    return requestStudentApi<StudentItem>(`/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
    });
}
