import type {
    CreateStudyPlanPayload,
    ListStudyPlansParams,
    PaginatedStudyPlansResponse,
    StudyPlanFormOptions,
    StudyPlanItem,
    StudyPlanStatus,
    UpdateStudyPlanPayload,
} from "@/types/study-plan";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestStudyPlanApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/study-plans${path}`, {
        credentials: "include",
        cache: "no-store",
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options?.headers,
        },
    });

    const payload = (await response
        .json()
        .catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !payload?.success || payload.data === undefined) {
        throw new Error(payload?.message || "Study plan API request failed.");
    }

    return payload.data;
}

export function fetchStudyPlanFormOptions(): Promise<StudyPlanFormOptions> {
    return requestStudyPlanApi<StudyPlanFormOptions>("/form-options");
}

export function fetchStudyPlans(
    params: ListStudyPlansParams = {}
): Promise<PaginatedStudyPlansResponse> {
    const searchParams = new URLSearchParams();
    if (params.date) searchParams.set("date", params.date);
    if (params.subjectId) searchParams.set("subjectId", params.subjectId);
    if (params.status) searchParams.set("status", params.status);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));

    const qs = searchParams.toString();
    return requestStudyPlanApi<PaginatedStudyPlansResponse>(
        qs ? `?${qs}` : ""
    );
}

export function createStudyPlan(
    payload: CreateStudyPlanPayload
): Promise<StudyPlanItem> {
    return requestStudyPlanApi<StudyPlanItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateStudyPlan(
    id: string,
    payload: UpdateStudyPlanPayload
): Promise<StudyPlanItem> {
    return requestStudyPlanApi<StudyPlanItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function updateStudyPlanStatus(
    id: string,
    status: StudyPlanStatus
): Promise<StudyPlanItem> {
    return requestStudyPlanApi<StudyPlanItem>(
        `/${encodeURIComponent(id)}/status`,
        {
            method: "PATCH",
            body: JSON.stringify({ status }),
        }
    );
}

export function deleteStudyPlan(id: string): Promise<{ id: string }> {
    return requestStudyPlanApi<{ id: string }>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}
