import { ObjectId } from "mongodb";
import { z } from "zod";

import { LEAVE_STATUSES } from "./leaves.types.js";

export const leaveObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid leave application ID format.",
    });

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
        { message: "Date must be a valid YYYY-MM-DD date." }
    );

const optionalStudentIdSchema = z
    .string()
    .trim()
    .refine((val) => val === "" || ObjectId.isValid(val), {
        message: "Invalid studentId format.",
    })
    .transform((val) => (val === "" ? undefined : val));

export const createLeaveApplicationSchema = z
    .object({
        studentId: z
            .string()
            .trim()
            .optional()
            .refine((val) => val === undefined || val === "" || ObjectId.isValid(val), {
                message: "Invalid studentId format.",
            })
            .transform((val) => (val === "" ? undefined : val)),
        startDate: dateKeySchema,
        endDate: dateKeySchema,
        reason: z
            .string()
            .trim()
            .min(1, "Leave reason is required.")
            .max(300, "Leave reason must be at most 300 characters."),
        description: z
            .string()
            .trim()
            .max(2000, "Description must be at most 2000 characters.")
            .optional(),
    })
    .refine((data) => data.endDate >= data.startDate, {
        message: "End date cannot be earlier than start date.",
        path: ["endDate"],
    });

export const listLeaveApplicationsQuerySchema = z.object({
    studentId: optionalStudentIdSchema.optional(),
    status: z.enum(["all", ...LEAVE_STATUSES]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const reviewLeaveApplicationSchema = z.object({
    status: z.enum(["approved", "rejected"], {
        message: "Status must be either approved or rejected.",
    }),
    reviewerRemarks: z
        .string()
        .trim()
        .max(500, "Reviewer remarks must be at most 500 characters.")
        .optional(),
});

export type CreateLeaveApplicationInput = z.infer<
    typeof createLeaveApplicationSchema
>;
export type ListLeaveApplicationsQuery = z.infer<
    typeof listLeaveApplicationsQuerySchema
>;
export type ReviewLeaveApplicationInput = z.infer<
    typeof reviewLeaveApplicationSchema
>;
