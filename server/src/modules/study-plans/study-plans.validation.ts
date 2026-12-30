import { ObjectId } from "mongodb";
import { z } from "zod";

import {
    STUDY_PLAN_PRIORITIES,
    STUDY_PLAN_STATUSES,
} from "./study-plans.types.js";

export const studyPlanObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid study plan ID format.",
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
        .refine((val) => val === "" || ObjectId.isValid(val), {
            message: `Invalid ${label} format.`,
        })
        .transform((val) => (val === "" ? undefined : val));

const dateKeySchema = z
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
        { message: "Study date must be a valid YYYY-MM-DD date." }
    );

const optionalDateKeySchema = z
    .string()
    .trim()
    .refine(
        (val) => {
            if (val === "") return true;
            if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
                return false;
            }
            const parsed = new Date(`${val}T00:00:00.000Z`);
            return (
                !Number.isNaN(parsed.getTime()) &&
                parsed.toISOString().slice(0, 10) === val
            );
        },
        { message: "Date filter must be a valid YYYY-MM-DD date." }
    )
    .transform((val) => (val === "" ? undefined : val));

const timeSchema = z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, {
        message: "Time must be in HH:MM (24-hour) format.",
    });

export const createStudyPlanSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Study plan title is required.")
            .max(150, "Title must be at most 150 characters."),
        subjectId: requiredObjectId("subjectId"),
        description: z
            .string()
            .trim()
            .max(1000, "Description must be at most 1000 characters.")
            .optional(),
        date: dateKeySchema,
        startTime: timeSchema,
        endTime: timeSchema,
        priority: z.enum(STUDY_PLAN_PRIORITIES).default("medium"),
        status: z.enum(STUDY_PLAN_STATUSES).default("pending"),
    })
    .refine((data) => data.endTime > data.startTime, {
        message: "End time must be later than start time.",
        path: ["endTime"],
    });

export const updateStudyPlanSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Study plan title cannot be empty.")
            .max(150, "Title must be at most 150 characters.")
            .optional(),
        subjectId: requiredObjectId("subjectId").optional(),
        description: z
            .string()
            .trim()
            .max(1000, "Description must be at most 1000 characters.")
            .optional(),
        date: dateKeySchema.optional(),
        startTime: timeSchema.optional(),
        endTime: timeSchema.optional(),
        priority: z.enum(STUDY_PLAN_PRIORITIES).optional(),
        status: z.enum(STUDY_PLAN_STATUSES).optional(),
    })
    .refine(
        (data) =>
            !data.startTime ||
            !data.endTime ||
            data.endTime > data.startTime,
        {
            message: "End time must be later than start time.",
            path: ["endTime"],
        }
    );

export const updateStudyPlanStatusSchema = z.object({
    status: z.enum(STUDY_PLAN_STATUSES, {
        message: "Status must be either pending or completed.",
    }),
});

export const listStudyPlansQuerySchema = z.object({
    date: optionalDateKeySchema.optional(),
    subjectId: optionalObjectId("subjectId").optional(),
    status: z.enum(["all", ...STUDY_PLAN_STATUSES]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateStudyPlanInput = z.infer<typeof createStudyPlanSchema>;
export type UpdateStudyPlanInput = z.infer<typeof updateStudyPlanSchema>;
export type UpdateStudyPlanStatusInput = z.infer<
    typeof updateStudyPlanStatusSchema
>;
export type ListStudyPlansQuery = z.infer<typeof listStudyPlansQuerySchema>;
