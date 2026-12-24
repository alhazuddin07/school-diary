import type {
    CreateTeacherAssignmentPayload,
    ListTeacherAssignmentsParams,
    PaginatedTeacherAssignmentsResponse,
    TeacherAssignmentFormOptions,
    TeacherAssignmentItem,
    UpdateTeacherAssignmentPayload,
} from "@/types/teacher";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestAssignmentApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(
        `${baseUrl}/api/v1/teacher-assignments${path}`,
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
        throw new Error(payload?.message || "Teacher assignment request failed.");
    }

    return payload.data as T;
}

export function fetchAssignmentFormOptions(): Promise<TeacherAssignmentFormOptions> {
    return requestAssignmentApi<TeacherAssignmentFormOptions>("/form-options");
}

export function fetchTeacherAssignments(
    params: ListTeacherAssignmentsParams
): Promise<PaginatedTeacherAssignmentsResponse> {
    const searchParams = new URLSearchParams();

    if (params.search) searchParams.set("search", params.search);
    if (params.teacherId) searchParams.set("teacherId", params.teacherId);
    if (params.classId) searchParams.set("classId", params.classId);
    if (params.sectionId) searchParams.set("sectionId", params.sectionId);
    if (params.subjectId) searchParams.set("subjectId", params.subjectId);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

    const queryString = searchParams.toString();
    return requestAssignmentApi<PaginatedTeacherAssignmentsResponse>(
        queryString ? `?${queryString}` : ""
    );
}

export function createTeacherAssignment(
    payload: CreateTeacherAssignmentPayload
): Promise<TeacherAssignmentItem> {
    return requestAssignmentApi<TeacherAssignmentItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateTeacherAssignment(
    id: string,
    payload: UpdateTeacherAssignmentPayload
): Promise<TeacherAssignmentItem> {
    return requestAssignmentApi<TeacherAssignmentItem>(
        `/${encodeURIComponent(id)}`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        }
    );
}

export function deleteTeacherAssignment(id: string): Promise<void> {
    return requestAssignmentApi<void>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}
