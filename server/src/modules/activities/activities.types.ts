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

export const TARGET_AUDIENCES = [
    "all",
    "students",
    "teachers",
    "parents",
    "selected_classes",
] as const;

export type ActivityTargetAudience = (typeof TARGET_AUDIENCES)[number];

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

export interface PaginatedParticipantsResult {
    participants: ActivityParticipantDetail[];
    counts: ActivityParticipantCounts;
    pagination: ActivityPaginationMeta;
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

export interface ActivityPaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedActivitiesResult {
    activities: ActivityItem[];
    pagination: ActivityPaginationMeta;
}

export interface ActivityFormOptions {
    classes: ActivityClassSummary[];
}
