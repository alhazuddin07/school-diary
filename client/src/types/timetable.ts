export const DAYS_OF_WEEK = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export const DAY_LABELS: Record<DayOfWeek, string> = {
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
};

export interface TimetableEntryItem {
    id: string;
    classId: string;
    className: string | null;
    sectionId: string;
    sectionName: string | null;
    subjectId: string;
    subjectName: string | null;
    subjectCode: string | null;
    teacherId: string;
    teacherName: string | null;
    teacherEmployeeId: string | null;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    room: string | null;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface TimetableFormOptions {
    classes: { id: string; name: string; academicYear: string }[];
    sections: { id: string; classId: string; name: string }[];
    subjects: { id: string; name: string; code: string }[];
    teachers: { id: string; name: string; employeeId: string }[];
    assignments: {
        teacherId: string;
        classId: string;
        sectionId: string;
        subjectId: string;
    }[];
    children: {
        studentId: string;
        studentCode: string;
        name: string;
        classId: string;
        sectionId: string;
        className: string | null;
        sectionName: string | null;
    }[];
}

export interface CreateTimetablePayload {
    classId: string;
    sectionId: string;
    subjectId: string;
    teacherId: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    room?: string;
}

export type UpdateTimetablePayload = Partial<CreateTimetablePayload>;

export interface ListTimetableParams {
    classId?: string;
    sectionId?: string;
    teacherId?: string;
    studentId?: string;
    dayOfWeek?: "all" | DayOfWeek;
}
