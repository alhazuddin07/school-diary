import type {
    AcademicPerformanceReportResult,
    AttendanceReportResult,
    ReportFormOptions,
    StudentOverviewReportResult,
} from "@/types/report";

interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
}

async function requestReportApi<T>(path: string): Promise<T> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!baseUrl) {
        throw new Error("API base URL is not configured.");
    }

    const response = await fetch(`${baseUrl}/api/v1/reports${path}`, {
        credentials: "include",
        cache: "no-store",
        headers: {
            "Content-Type": "application/json",
        },
    });

    const payload = (await response
        .json()
        .catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !payload?.success || payload.data === undefined) {
        throw new Error(payload?.message || "Reports API request failed.");
    }

    return payload.data;
}

export function fetchReportFormOptions(): Promise<ReportFormOptions> {
    return requestReportApi<ReportFormOptions>("/form-options");
}

export function fetchAttendanceReport(params: {
    startDate?: string;
    endDate?: string;
    classId?: string;
    sectionId?: string;
}): Promise<AttendanceReportResult> {
    const sp = new URLSearchParams();
    if (params.startDate) sp.set("startDate", params.startDate);
    if (params.endDate) sp.set("endDate", params.endDate);
    if (params.classId) sp.set("classId", params.classId);
    if (params.sectionId) sp.set("sectionId", params.sectionId);
    const qs = sp.toString();
    return requestReportApi<AttendanceReportResult>(
        `/attendance${qs ? `?${qs}` : ""}`
    );
}

export function fetchAcademicReport(params: {
    examId?: string;
    classId?: string;
    sectionId?: string;
}): Promise<AcademicPerformanceReportResult> {
    const sp = new URLSearchParams();
    if (params.examId) sp.set("examId", params.examId);
    if (params.classId) sp.set("classId", params.classId);
    if (params.sectionId) sp.set("sectionId", params.sectionId);
    const qs = sp.toString();
    return requestReportApi<AcademicPerformanceReportResult>(
        `/academic${qs ? `?${qs}` : ""}`
    );
}

export function fetchStudentOverviewReport(): Promise<StudentOverviewReportResult> {
    return requestReportApi<StudentOverviewReportResult>("/students");
}
