import type {
    SchoolSettingsData,
    UpdateSchoolSettingsPayload,
} from "@/types/settings";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestSettingsApi<T>(
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/settings`, {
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
        throw new Error(payload?.message || "Settings API request failed.");
    }

    return payload.data;
}

export function fetchSchoolSettings(): Promise<SchoolSettingsData> {
    return requestSettingsApi<SchoolSettingsData>();
}

export function updateSchoolSettings(
    payload: UpdateSchoolSettingsPayload
): Promise<SchoolSettingsData> {
    return requestSettingsApi<SchoolSettingsData>({
        method: "PATCH",
        body: JSON.stringify(payload),
    });
}
