export type DateFormatOption = "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY";
export type DefaultAttendanceStatus =
    | "present"
    | "absent"
    | "late"
    | "excused";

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

export interface UpdateSchoolSettingsPayload {
    schoolInfo?: SchoolInfoSettings;
    academic?: AcademicSettings;
    attendance?: AttendanceSettings;
    system?: SystemPreferencesSettings;
}
