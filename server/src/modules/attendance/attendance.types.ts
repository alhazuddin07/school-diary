export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceSummaryStats {
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
    attendanceRate: number;
}

export interface AttendanceRecordItem {
    id: string;
    studentId: string;
    studentCode: string;
    studentName: string;
    rollNumber: number;
    classId: string;
    className: string | null;
    sectionId: string;
    sectionName: string | null;
    markedBy: string;
    markedByName: string | null;
    date: string;
    dateKey: string;
    status: AttendanceStatus;
    remarks: string | null;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface AttendancePaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedAttendanceResult {
    records: AttendanceRecordItem[];
    summary: AttendanceSummaryStats;
    pagination: AttendancePaginationMeta;
}

export interface AttendanceSheetStudent {
    studentId: string;
    studentCode: string;
    name: string;
    rollNumber: number;
    attendanceId: string | null;
    status: AttendanceStatus | null;
    remarks: string | null;
}

export interface AttendanceSheetResult {
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    dateKey: string;
    students: AttendanceSheetStudent[];
}

export interface AttendanceClassOption {
    id: string;
    name: string;
    academicYear: string;
}

export interface AttendanceSectionOption {
    id: string;
    classId: string;
    name: string;
}

export interface AttendanceStudentOption {
    id: string;
    studentCode: string;
    name: string;
    classId: string;
    sectionId: string;
    className: string | null;
    sectionName: string | null;
}

export interface AttendanceFormOptions {
    classes: AttendanceClassOption[];
    sections: AttendanceSectionOption[];
    students: AttendanceStudentOption[];
}

export interface StudentAttendanceReportRow {
    studentId: string;
    studentCode: string;
    studentName: string;
    className: string | null;
    sectionName: string | null;
    rollNumber: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
    attendanceRate: number;
}

export interface AttendanceReportResult {
    summary: AttendanceSummaryStats;
    studentBreakdown: StudentAttendanceReportRow[];
}
