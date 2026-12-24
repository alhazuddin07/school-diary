import type {
    CreateDailyDiaryPayload,
    DailyDiaryFormOptions,
    DailyDiaryItem,
    ListDailyDiariesParams,
    PaginatedDailyDiariesResponse,
    UpdateDailyDiaryPayload,
} from "@/types/daily-diary";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestDiaryApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/daily-diaries${path}`, {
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
        throw new Error(payload?.message || "Daily Diary API request failed.");
    }

    return payload.data as T;
}

export function fetchDailyDiaryFormOptions(): Promise<DailyDiaryFormOptions> {
    return requestDiaryApi<DailyDiaryFormOptions>("/form-options");
}

export function fetchDailyDiaries(
    params: ListDailyDiariesParams
): Promise<PaginatedDailyDiariesResponse> {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.classId) sp.set("classId", params.classId);
    if (params.sectionId) sp.set("sectionId", params.sectionId);
    if (params.subjectId) sp.set("subjectId", params.subjectId);
    if (params.teacherId) sp.set("teacherId", params.teacherId);
    if (params.studentId) sp.set("studentId", params.studentId);
    if (params.date) sp.set("date", params.date);
    if (params.startDate) sp.set("startDate", params.startDate);
    if (params.endDate) sp.set("endDate", params.endDate);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.sortBy) sp.set("sortBy", params.sortBy);
    if (params.sortOrder) sp.set("sortOrder", params.sortOrder);

    const qs = sp.toString();
    return requestDiaryApi<PaginatedDailyDiariesResponse>(qs ? `?${qs}` : "");
}

export function createDailyDiary(
    payload: CreateDailyDiaryPayload
): Promise<DailyDiaryItem> {
    return requestDiaryApi<DailyDiaryItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateDailyDiary(
    id: string,
    payload: UpdateDailyDiaryPayload
): Promise<DailyDiaryItem> {
    return requestDiaryApi<DailyDiaryItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function deleteDailyDiary(id: string): Promise<void> {
    return requestDiaryApi<void>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}
