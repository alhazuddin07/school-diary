export const ACTIVITY_TYPES = [
    "academic",
    "cultural",
    "sports",
    "competition",
    "meeting",
    "celebration",
    "other",
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
    academic: "Academic",
    cultural: "Cultural",
    sports: "Sports",
    competition: "Competition",
    meeting: "Meeting",
    celebration: "Celebration",
    other: "Other",
};

export const TARGET_AUDIENCES = [
    "all",
    "students",
    "teachers",
    "parents",
    "selected_classes",
] as const;

export type ActivityTargetAudience = (typeof TARGET_AUDIENCES)[number];

export const TARGET_AUDIENCE_LABELS: Record<ActivityTargetAudience, string> = {
    all: "Everyone",
    students: "All Students",
    teachers: "All Teachers",
    parents: "All Parents",
    selected_classes: "Selected Classes",
};

export const ACTIVITY_STATUSES = [
    "draft",
    "published",
    "cancelled",
    "completed",
] as const;

export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export const PARTICIPANT_STATUSES = [
    "registered",
    "cancelled",
    "attended",
    "absent",
] as const;

export type ParticipantStatus = (typeof PARTICIPANT_STATUSES)[number];

export interface StudentActivityRegistration {
    id: string;
    status: ParticipantStatus;
    registeredAt: string | null;
    cancelledAt: string | null;
    attendanceMarkedAt: string | null;
}

export interface ActivityParticipantCounts {
    registered: number;
    cancelled: number;
    attended: number;
    absent: number;
    total: number;
}

export interface ActivityParticipantDetail {
    id: string;
    activityId: string;
    studentId: string;
    studentCode: string;
    studentName: string;
    rollNumber: number;
    className: string | null;
    sectionName: string | null;
    status: ParticipantStatus;
    registeredAt: string | null;
    cancelledAt: string | null;
    attendanceMarkedAt: string | null;
    attendanceMarkedByName: string | null;
}

export interface PaginatedParticipantsResponse {
    participants: ActivityParticipantDetail[];
    counts: ActivityParticipantCounts;
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface ActivityClassSummary {
    id: string;
    name: string;
    academicYear: string;
}

export interface ActivityItem {
    id: string;
    title: string;
    description: string;
    activityType: ActivityType;
    eventDate: string;
    eventDateKey: string;
    startTime: string;
    endTime: string;
    venue: string;
    targetAudience: ActivityTargetAudience;
    classIds: string[];
    classes: ActivityClassSummary[];
    status: ActivityStatus;
    createdBy: string;
    createdByName: string | null;
    myRegistration?: StudentActivityRegistration | null;
    participantCounts?: ActivityParticipantCounts;
    createdAt: string | null;
    updatedAt: string | null;
}

export interface PaginatedActivitiesResponse {
    activities: ActivityItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface ActivityFormOptions {
    classes: ActivityClassSummary[];
}

export interface CreateActivityPayload {
    title: string;
    description: string;
    activityType: ActivityType;
    eventDate: string;
    startTime: string;
    endTime: string;
    venue: string;
    targetAudience: ActivityTargetAudience;
    classIds?: string[];
    status?: "draft" | "published";
}

export type UpdateActivityPayload = Partial<
    Omit<CreateActivityPayload, "status">
> & {
    status?: ActivityStatus;
};

export interface ListActivitiesParams {
    search?: string;
    activityType?: "all" | ActivityType;
    status?: "all" | ActivityStatus;
    targetAudience?: "all" | ActivityTargetAudience;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
    sortBy?: "eventDate" | "createdAt" | "title";
    sortOrder?: "asc" | "desc";
}
