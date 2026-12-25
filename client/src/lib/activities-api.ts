import type {
    ActivityFormOptions,
    ActivityItem,
    ActivityParticipantDetail,
    CreateActivityPayload,
    ListActivitiesParams,
    PaginatedActivitiesResponse,
    PaginatedParticipantsResponse,
    ParticipantStatus,
    StudentActivityRegistration,
    UpdateActivityPayload,
} from "@/types/activities";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestActivitiesApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/activities${path}`, {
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
        throw new Error(payload?.message || "Activities API request failed.");
    }

    return payload.data as T;
}

export function fetchActivityFormOptions(): Promise<ActivityFormOptions> {
    return requestActivitiesApi<ActivityFormOptions>("/form-options");
}

export function fetchActivitiesList(
    params: ListActivitiesParams
): Promise<PaginatedActivitiesResponse> {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.activityType) sp.set("activityType", params.activityType);
    if (params.status) sp.set("status", params.status);
    if (params.targetAudience) sp.set("targetAudience", params.targetAudience);
    if (params.startDate) sp.set("startDate", params.startDate);
    if (params.endDate) sp.set("endDate", params.endDate);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.sortBy) sp.set("sortBy", params.sortBy);
    if (params.sortOrder) sp.set("sortOrder", params.sortOrder);

    const qs = sp.toString();
    return requestActivitiesApi<PaginatedActivitiesResponse>(qs ? `?${qs}` : "");
}

export function createActivity(
    payload: CreateActivityPayload
): Promise<ActivityItem> {
    return requestActivitiesApi<ActivityItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateActivity(
    id: string,
    payload: UpdateActivityPayload
): Promise<ActivityItem> {
    return requestActivitiesApi<ActivityItem>(`/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}

export function publishActivity(id: string): Promise<ActivityItem> {
    return requestActivitiesApi<ActivityItem>(
        `/${encodeURIComponent(id)}/publish`,
        {
            method: "PATCH",
        }
    );
}

export function cancelActivity(id: string): Promise<ActivityItem> {
    return requestActivitiesApi<ActivityItem>(
        `/${encodeURIComponent(id)}/cancel`,
        {
            method: "PATCH",
        }
    );
}

export function deleteActivity(id: string): Promise<void> {
    return requestActivitiesApi<void>(`/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}

export function registerForActivity(
    activityId: string
): Promise<StudentActivityRegistration> {
    return requestActivitiesApi<StudentActivityRegistration>(
        `/${encodeURIComponent(activityId)}/register`,
        {
            method: "POST",
        }
    );
}

export function cancelActivityRegistration(
    activityId: string
): Promise<StudentActivityRegistration> {
    return requestActivitiesApi<StudentActivityRegistration>(
        `/${encodeURIComponent(activityId)}/cancel-registration`,
        {
            method: "PATCH",
        }
    );
}

export function fetchActivityParticipants(
    activityId: string,
    params: {
        search?: string;
        status?: "all" | ParticipantStatus;
        page?: number;
        limit?: number;
    }
): Promise<PaginatedParticipantsResponse> {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.status) sp.set("status", params.status);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    const qs = sp.toString();
    return requestActivitiesApi<PaginatedParticipantsResponse>(
        `/${encodeURIComponent(activityId)}/participants${qs ? `?${qs}` : ""}`
    );
}

export function markActivityParticipantAttendance(
    activityId: string,
    participantId: string,
    status: "attended" | "absent"
): Promise<ActivityParticipantDetail> {
    return requestActivitiesApi<ActivityParticipantDetail>(
        `/${encodeURIComponent(activityId)}/participants/${encodeURIComponent(participantId)}/attendance`,
        {
            method: "PATCH",
            body: JSON.stringify({ status }),
        }
    );
}
