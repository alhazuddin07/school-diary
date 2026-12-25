import { ObjectId } from "mongodb";
import { z } from "zod";

import {
    ACTIVITY_STATUSES,
    ACTIVITY_TYPES,
    PARTICIPANT_STATUSES,
    TARGET_AUDIENCES,
} from "./activities.types.js";

export const activityObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid activity ID format.",
    });

export const participantObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid participant ID format.",
    });

const classIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid class ID format.",
    });

export const dateKeySchema = z
    .string()
    .trim()
    .refine(
        (val) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
                return false;
            }
            const parsed = new Date(`${val}T00:00:00.000Z`);
            return (
                !Number.isNaN(parsed.getTime()) &&
                parsed.toISOString().slice(0, 10) === val
            );
        },
        { message: "Event date must be a valid YYYY-MM-DD date." }
    );

export const timeSchema = z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, {
        message: "Time must be in HH:MM (24-hour) format.",
    });

export const createActivitySchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Activity title is required.")
            .max(150, "Title must be at most 150 characters."),
        description: z
            .string()
            .trim()
            .min(1, "Activity description is required.")
            .max(3000, "Description must be at most 3000 characters."),
        activityType: z.enum(ACTIVITY_TYPES, {
            message: "Invalid activity type.",
        }),
        eventDate: dateKeySchema,
        startTime: timeSchema,
        endTime: timeSchema,
        venue: z
            .string()
            .trim()
            .min(1, "Venue is required.")
            .max(200, "Venue must be at most 200 characters."),
        targetAudience: z.enum(TARGET_AUDIENCES, {
            message: "Invalid target audience.",
        }),
        classIds: z.array(classIdSchema).optional().default([]),
        status: z.enum(["draft", "published"]).default("draft"),
    })
    .refine((data) => data.endTime > data.startTime, {
        message: "End time must be later than start time.",
    })
    .refine(
        (data) =>
            data.targetAudience !== "selected_classes" ||
            data.classIds.length > 0,
        {
            message:
                "Please select at least one class when target audience is Selected Classes.",
        }
    );

export const updateActivitySchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Title cannot be empty.")
            .max(150, "Title must be at most 150 characters.")
            .optional(),
        description: z
            .string()
            .trim()
            .min(1, "Description cannot be empty.")
            .max(3000, "Description must be at most 3000 characters.")
            .optional(),
        activityType: z
            .enum(ACTIVITY_TYPES, { message: "Invalid activity type." })
            .optional(),
        eventDate: dateKeySchema.optional(),
        startTime: timeSchema.optional(),
        endTime: timeSchema.optional(),
        venue: z
            .string()
            .trim()
            .min(1, "Venue cannot be empty.")
            .max(200, "Venue must be at most 200 characters.")
            .optional(),
        targetAudience: z
            .enum(TARGET_AUDIENCES, { message: "Invalid target audience." })
            .optional(),
        classIds: z.array(classIdSchema).optional(),
        status: z
            .enum(ACTIVITY_STATUSES, { message: "Invalid status." })
            .optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const listActivitiesQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    activityType: z
        .enum(["all", ...ACTIVITY_TYPES])
        .default("all"),
    status: z
        .enum(["all", ...ACTIVITY_STATUSES])
        .default("all"),
    targetAudience: z
        .enum(["all", ...TARGET_AUDIENCES])
        .default("all"),
    startDate: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined))
        .refine((val) => !val || dateKeySchema.safeParse(val).success, {
            message: "startDate must be a valid YYYY-MM-DD date.",
        }),
    endDate: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined))
        .refine((val) => !val || dateKeySchema.safeParse(val).success, {
            message: "endDate must be a valid YYYY-MM-DD date.",
        }),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z
        .enum(["eventDate", "createdAt", "title"])
        .default("eventDate"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export const listParticipantsQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    status: z.enum(["all", ...PARTICIPANT_STATUSES]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const markParticipantAttendanceSchema = z.object({
    status: z.enum(["attended", "absent"], {
        message: "Attendance status must be attended or absent.",
    }),
});

export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;
export type ListParticipantsQuery = z.infer<typeof listParticipantsQuerySchema>;
export type MarkParticipantAttendanceInput = z.infer<
    typeof markParticipantAttendanceSchema
>;
