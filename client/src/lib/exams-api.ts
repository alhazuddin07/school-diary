import type {
    CreateExamPayload,
    ExamFormOptions,
    ExamItem,
    ExamMarksSheet,
    ExamResultItem,
    ListExamsParams,
    PaginatedExamsResponse,
    PublishedExamResultGroup,
    SaveResultPayload,
    UpdateExamPayload,
} from "@/types/exams";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestExamsApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/exams${path}`, {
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
        throw new Error(payload?.message || "Exams API request failed.");
    }

    return payload.data as T;
}

export function fetchExamFormOptions(): Promise<ExamFormOptions> {
    return requestExamsApi<ExamFormOptions>("/form-options");
}

export function fetchExamsList(
    params: ListExamsParams
): Promise<PaginatedExamsResponse> {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.classId) sp.set("classId", params.classId);
    if (params.sectionId) sp.set("sectionId", params.sectionId);
    if (params.examType) sp.set("examType", params.examType);
    if (params.status) sp.set("status", params.status);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.sortBy) sp.set("sortBy", params.sortBy);
    if (params.sortOrder) sp.set("sortOrder", params.sortOrder);
    const qs = sp.toString();
    return requestExamsApi<PaginatedExamsResponse>(qs ? `?${qs}` : "");
}

export function createExam(payload: CreateExamPayload): Promise<ExamItem> {
    return requestExamsApi<ExamItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateExam(
    id: string,
    payload: UpdateExamPayload
): Promise<ExamItem> {
    return requestExamsApi<ExamItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function publishExam(id: string): Promise<ExamItem> {
    return requestExamsApi<ExamItem>(`/${encodeURIComponent(id)}/publish`, {
        method: "PATCH",
    });
}

export function deleteExam(id: string): Promise<void> {
    return requestExamsApi<void>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}

export function fetchExamMarksSheet(examId: string): Promise<ExamMarksSheet> {
    return requestExamsApi<ExamMarksSheet>(
        `/${encodeURIComponent(examId)}/marks-sheet`
    );
}

export function createExamResult(
    examId: string,
    payload: SaveResultPayload
): Promise<ExamResultItem> {
    return requestExamsApi<ExamResultItem>(
        `/${encodeURIComponent(examId)}/results`,
        {
            method: "POST",
            body: JSON.stringify(payload),
        }
    );
}

export function updateExamResult(
    examId: string,
    payload: SaveResultPayload
): Promise<ExamResultItem> {
    return requestExamsApi<ExamResultItem>(
        `/${encodeURIComponent(examId)}/results`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        }
    );
}

export function fetchMyPublishedResults(): Promise<PublishedExamResultGroup[]> {
    return requestExamsApi<PublishedExamResultGroup[]>("/results/my");
}

export function fetchChildrenPublishedResults(
    studentId?: string
): Promise<PublishedExamResultGroup[]> {
    const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
    return requestExamsApi<PublishedExamResultGroup[]>(
        `/results/children${qs}`
    );
}
