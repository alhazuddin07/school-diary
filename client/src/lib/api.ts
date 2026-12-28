import type { DashboardData } from "@/types/dashboard";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

export class DashboardApiError extends Error {
    status?: number;

    constructor(message: string, status?: number) {
        super(message);
        this.name = "DashboardApiError";
        this.status = status;
    }
}

export const fetchDashboardData = async (
    studentId?: string | null
): Promise<DashboardData> => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const query = studentId
        ? `?studentId=${encodeURIComponent(studentId)}`
        : "";

    const response = await fetch(`${baseUrl}/api/v1/dashboard${query}`, {
        method: "GET",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
        cache: "no-store",
    });

    const payload = (await response.json().catch(() => null)) as ApiResponse<DashboardData> | null;

    if (!response.ok || !payload?.success || !payload.data) {
        throw new DashboardApiError(
            payload?.message || "Failed to load dashboard data.",
            response.status
        );
    }

    return payload.data;
};
