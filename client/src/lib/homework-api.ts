import type {
    CreateHomeworkPayload,
    EvaluateSubmissionPayload,
    HomeworkFormOptions,
    HomeworkItem,
    HomeworkSubmissionDetail,
    ListHomeworkParams,
    PaginatedHomeworkResponse,
    ReturnSubmissionPayload,
    StudentOwnSubmission,
    UpdateHomeworkPayload,
} from "@/types/homework";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestHomeworkApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/homework${path}`, {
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
        throw new Error(payload?.message || "Homework API request failed.");
    }

    return payload.data as T;
}

export function fetchHomeworkFormOptions(): Promise<HomeworkFormOptions> {
    return requestHomeworkApi<HomeworkFormOptions>("/form-options");
}

export function fetchHomeworkList(
    params: ListHomeworkParams
): Promise<PaginatedHomeworkResponse> {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.classId) sp.set("classId", params.classId);
    if (params.sectionId) sp.set("sectionId", params.sectionId);
    if (params.subjectId) sp.set("subjectId", params.subjectId);
    if (params.teacherId) sp.set("teacherId", params.teacherId);
    if (params.studentId) sp.set("studentId", params.studentId);
    if (params.status) sp.set("status", params.status);
    if (params.startDate) sp.set("startDate", params.startDate);
    if (params.endDate) sp.set("endDate", params.endDate);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.sortBy) sp.set("sortBy", params.sortBy);
    if (params.sortOrder) sp.set("sortOrder", params.sortOrder);

    const qs = sp.toString();
    return requestHomeworkApi<PaginatedHomeworkResponse>(qs ? `?${qs}` : "");
}

export function createHomework(
    payload: CreateHomeworkPayload
): Promise<HomeworkItem> {
    return requestHomeworkApi<HomeworkItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateHomework(
    id: string,
    payload: UpdateHomeworkPayload
): Promise<HomeworkItem> {
    return requestHomeworkApi<HomeworkItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function deleteHomework(id: string): Promise<void> {
    return requestHomeworkApi<void>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}

export function submitHomeworkResponse(
    homeworkId: string,
    content: string
): Promise<StudentOwnSubmission> {
    return requestHomeworkApi<StudentOwnSubmission>(
        `/${encodeURIComponent(homeworkId)}/submit`,
        {
            method: "POST",
            body: JSON.stringify({ content }),
        }
    );
}

export function updateHomeworkResponse(
    homeworkId: string,
    content: string
): Promise<StudentOwnSubmission> {
    return requestHomeworkApi<StudentOwnSubmission>(
        `/${encodeURIComponent(homeworkId)}/submit`,
        {
            method: "PATCH",
            body: JSON.stringify({ content }),
        }
    );
}

export function fetchHomeworkSubmissions(
    homeworkId: string
): Promise<HomeworkSubmissionDetail[]> {
    return requestHomeworkApi<HomeworkSubmissionDetail[]>(
        `/${encodeURIComponent(homeworkId)}/submissions`
    );
}

export function evaluateHomeworkSubmission(
    submissionId: string,
    payload: EvaluateSubmissionPayload
): Promise<HomeworkSubmissionDetail> {
    return requestHomeworkApi<HomeworkSubmissionDetail>(
        `/submissions/${encodeURIComponent(submissionId)}/evaluate`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        }
    );
}

export function returnHomeworkSubmission(
    submissionId: string,
    payload: ReturnSubmissionPayload
): Promise<HomeworkSubmissionDetail> {
    return requestHomeworkApi<HomeworkSubmissionDetail>(
        `/submissions/${encodeURIComponent(submissionId)}/return`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        }
    );
}
