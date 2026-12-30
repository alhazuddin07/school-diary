import type {
    CreateLeaveApplicationPayload,
    LeaveApplicationItem,
    ListLeaveApplicationsParams,
    PaginatedLeaveApplicationsResponse,
    ReviewLeaveApplicationPayload,
} from "@/types/leave";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestLeaveApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(
        `${baseUrl}/api/v1/leave-applications${path}`,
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

    const payload = (await response
        .json()
        .catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !payload?.success || payload.data === undefined) {
        throw new Error(
            payload?.message || "Leave application API request failed."
        );
    }

    return payload.data;
}

export function fetchLeaveApplications(
    params: ListLeaveApplicationsParams = {}
): Promise<PaginatedLeaveApplicationsResponse> {
    const searchParams = new URLSearchParams();
    if (params.studentId) searchParams.set("studentId", params.studentId);
    if (params.status) searchParams.set("status", params.status);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));

    const qs = searchParams.toString();
    return requestLeaveApi<PaginatedLeaveApplicationsResponse>(
        qs ? `?${qs}` : ""
    );
}

export function createLeaveApplication(
    payload: CreateLeaveApplicationPayload
): Promise<LeaveApplicationItem> {
    return requestLeaveApi<LeaveApplicationItem>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function reviewLeaveApplication(
    id: string,
    payload: ReviewLeaveApplicationPayload
): Promise<LeaveApplicationItem> {
    return requestLeaveApi<LeaveApplicationItem>(
        `/${encodeURIComponent(id)}/review`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        }
    );
}
