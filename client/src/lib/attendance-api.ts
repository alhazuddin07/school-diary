import type {
    AttendanceFormOptions,
    AttendanceRecordItem,
    AttendanceReportResponse,
    AttendanceSheetResponse,
    BulkAttendancePayload,
    ListAttendanceParams,
    PaginatedAttendanceResponse,
    UpdateAttendancePayload,
} from "@/types/attendance";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestAttendanceApi<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/attendance${path}`, {
        credentials: "include",
        cache: "no-store",
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options?.headers,
        },
    });

    const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !payload?.success || payload.data === undefined) {
        throw new Error(payload?.message || "Attendance API request failed.");
    }

    return payload.data;
}

export function fetchAttendanceFormOptions(): Promise<AttendanceFormOptions> {
    return requestAttendanceApi<AttendanceFormOptions>("/form-options");
}

export function fetchAttendanceSheet(params: {
    classId: string;
    sectionId: string;
    date: string;
}): Promise<AttendanceSheetResponse> {
    const sp = new URLSearchParams({
        classId: params.classId,
        sectionId: params.sectionId,
        date: params.date,
    });
    return requestAttendanceApi<AttendanceSheetResponse>(
        `/sheet?${sp.toString()}`
    );
}

export function submitBulkAttendance(
    payload: BulkAttendancePayload
): Promise<AttendanceRecordItem[]> {
    return requestAttendanceApi<AttendanceRecordItem[]>("", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function updateAttendanceRecord(
    id: string,
    payload: UpdateAttendancePayload
): Promise<AttendanceRecordItem> {
    return requestAttendanceApi<AttendanceRecordItem>(
        `/${encodeURIComponent(id)}`,
        {
            method: "PATCH",
            body: JSON.stringify(payload),
        }
    );
}

export function fetchAttendanceRecords(
    params: ListAttendanceParams
): Promise<PaginatedAttendanceResponse> {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.classId) sp.set("classId", params.classId);
    if (params.sectionId) sp.set("sectionId", params.sectionId);
    if (params.studentId) sp.set("studentId", params.studentId);
    if (params.status) sp.set("status", params.status);
    if (params.date) sp.set("date", params.date);
    if (params.startDate) sp.set("startDate", params.startDate);
    if (params.endDate) sp.set("endDate", params.endDate);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    if (params.sortOrder) sp.set("sortOrder", params.sortOrder);

    const qs = sp.toString();
    return requestAttendanceApi<PaginatedAttendanceResponse>(
        qs ? `?${qs}` : ""
    );
}

export function fetchAttendanceReport(params: {
    classId?: string;
    sectionId?: string;
    studentId?: string;
    startDate?: string;
    endDate?: string;
}): Promise<AttendanceReportResponse> {
    const sp = new URLSearchParams();
    if (params.classId) sp.set("classId", params.classId);
    if (params.sectionId) sp.set("sectionId", params.sectionId);
    if (params.studentId) sp.set("studentId", params.studentId);
    if (params.startDate) sp.set("startDate", params.startDate);
    if (params.endDate) sp.set("endDate", params.endDate);

    const qs = sp.toString();
    return requestAttendanceApi<AttendanceReportResponse>(
        `/report${qs ? `?${qs}` : ""}`
    );
}
