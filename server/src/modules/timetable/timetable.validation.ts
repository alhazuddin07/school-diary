import { ObjectId } from "mongodb";
import { z } from "zod";

import { DAYS_OF_WEEK } from "./timetable.types.js";

export const timetableObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid timetable entry ID format.",
    });

const requiredObjectId = (label: string) =>
    z
        .string()
        .trim()
        .refine((val) => ObjectId.isValid(val), {
            message: `Invalid ${label} format.`,
        });

const optionalObjectId = (label: string) =>
    z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined))
        .refine((val) => !val || ObjectId.isValid(val), {
            message: `Invalid ${label} format.`,
        });

export const timeSchema = z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, {
        message: "Time must be in HH:MM (24-hour) format.",
    });

export const createTimetableSchema = z
    .object({
        classId: requiredObjectId("classId"),
        sectionId: requiredObjectId("sectionId"),
        subjectId: requiredObjectId("subjectId"),
        teacherId: requiredObjectId("teacherId"),
        dayOfWeek: z.enum(DAYS_OF_WEEK, { message: "Invalid day of week." }),
        startTime: timeSchema,
        endTime: timeSchema,
        room: z
            .string()
            .trim()
            .max(100, "Room must be at most 100 characters.")
            .optional(),
    })
    .refine((data) => data.endTime > data.startTime, {
        message: "End time must be later than start time.",
    });

export const updateTimetableSchema = z
    .object({
        classId: requiredObjectId("classId").optional(),
        sectionId: requiredObjectId("sectionId").optional(),
        subjectId: requiredObjectId("subjectId").optional(),
        teacherId: requiredObjectId("teacherId").optional(),
        dayOfWeek: z
            .enum(DAYS_OF_WEEK, { message: "Invalid day of week." })
            .optional(),
        startTime: timeSchema.optional(),
        endTime: timeSchema.optional(),
        room: z
            .string()
            .trim()
            .max(100, "Room must be at most 100 characters.")
            .optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const listTimetableQuerySchema = z.object({
    classId: optionalObjectId("classId"),
    sectionId: optionalObjectId("sectionId"),
    teacherId: optionalObjectId("teacherId"),
    studentId: optionalObjectId("studentId"),
    dayOfWeek: z.enum(["all", ...DAYS_OF_WEEK]).default("all"),
});

export type CreateTimetableInput = z.infer<typeof createTimetableSchema>;
export type UpdateTimetableInput = z.infer<typeof updateTimetableSchema>;
export type ListTimetableQuery = z.infer<typeof listTimetableQuerySchema>;
