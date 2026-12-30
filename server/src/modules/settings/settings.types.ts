export const DATE_FORMATS = ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"] as const;
export type DateFormatOption = (typeof DATE_FORMATS)[number];

export const DEFAULT_ATTENDANCE_STATUSES = [
    "present",
    "absent",
    "late",
    "excused",
] as const;
export type DefaultAttendanceStatus =
    (typeof DEFAULT_ATTENDANCE_STATUSES)[number];

export interface SchoolInfoSettings {
    schoolName: string;
    address: string;
    contactEmail: string;
    phoneNumber: string;
}

export interface AcademicSettings {
    currentAcademicYear: string;
    academicSession: string;
    gradingSystemLabel: string;
    defaultPassPercentage: number;
}

export interface AttendanceSettings {
    schoolStartTime: string;
    lateThresholdMinutes: number;
    countLateAsPresent: boolean;
    defaultStatus: DefaultAttendanceStatus;
}

export interface SystemPreferencesSettings {
    timezone: string;
    dateFormat: DateFormatOption;
    maintenanceMode: boolean;
}

export interface SchoolSettingsData {
    schoolInfo: SchoolInfoSettings;
    academic: AcademicSettings;
    attendance: AttendanceSettings;
    system: SystemPreferencesSettings;
    updatedAt: string | null;
}
