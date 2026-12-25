import type {
    CreateTimetablePayload,
    ListTimetableParams,
    TimetableEntryItem,
    TimetableFormOptions,
    UpdateTimetablePayload,
} from "@/types/timetable";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestTimetableApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/timetable${path}`, {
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
        throw new Error(payload?.message || "Timetable API request failed.");
    }

    return payload.data as T;
}

export function fetchTimetableFormOptions(): Promise<TimetableFormOptions> {
    return requestTimetableApi<TimetableFormOptions>("/form-options");
}

export function fetchTimetableList(
    params: ListTimetableParams
): Promise<TimetableEntryItem[]> {
    const sp = new URLSearchParams();
    if (params.classId) sp.set("classId", params.classId);
    if (params.sectionId) sp.set("sectionId", params.sectionId);
    if (params.teacherId) sp.set("teacherId", params.teacherId);
    if (params.studentId) sp.set("studentId", params.studentId);
    if (params.dayOfWeek) sp.set("dayOfWeek", params.dayOfWeek);
    const qs = sp.toString();
    return requestTimetableApi<TimetableEntryItem[]>(qs ? `?${qs}` : "");
}

export function createTimetableEntry(
    payload: CreateTimetablePayload
): Promise<TimetableEntryItem> {
    return requestTimetableApi<TimetableEntryItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateTimetableEntry(
    id: string,
    payload: UpdateTimetablePayload
): Promise<TimetableEntryItem> {
    return requestTimetableApi<TimetableEntryItem>(
        `/${encodeURIComponent(id)}`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        }
    );
}

export function deleteTimetableEntry(id: string): Promise<void> {
    return requestTimetableApi<void>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}
