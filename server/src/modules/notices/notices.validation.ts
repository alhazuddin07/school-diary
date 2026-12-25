import { ObjectId } from "mongodb";
import { z } from "zod";

import {
    NOTICE_AUDIENCES,
    NOTICE_CATEGORIES,
    NOTICE_STATUSES,
} from "./notices.types.js";

export const noticeObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid notice ID format.",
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
        { message: "Date must be a valid YYYY-MM-DD date." }
    );

const optionalDateKeySchema = z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine((val) => !val || dateKeySchema.safeParse(val).success, {
        message: "Date must be a valid YYYY-MM-DD date.",
    });

export const createNoticeSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Notice title is required.")
            .max(150, "Title must be at most 150 characters."),
        content: z
            .string()
            .trim()
            .min(1, "Notice content is required.")
            .max(5000, "Content must be at most 5000 characters."),
        category: z.enum(NOTICE_CATEGORIES, {
            message: "Invalid notice category.",
        }),
        targetAudience: z.enum(NOTICE_AUDIENCES, {
            message: "Invalid target audience.",
        }),
        classIds: z.array(classIdSchema).optional().default([]),
        status: z.enum(["draft", "published"]).default("draft"),
        publishAt: optionalDateKeySchema,
        expiryDate: optionalDateKeySchema,
    })
    .refine(
        (data) =>
            !data.publishAt ||
            !data.expiryDate ||
            data.expiryDate >= data.publishAt,
        {
            message: "Expiry date cannot be earlier than publish date.",
        }
    )
    .refine(
        (data) =>
            data.targetAudience !== "selected_classes" ||
            data.classIds.length > 0,
        {
            message:
                "Please select at least one class when target audience is Selected Classes.",
        }
    );

export const updateNoticeSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Title cannot be empty.")
            .max(150, "Title must be at most 150 characters.")
            .optional(),
        content: z
            .string()
            .trim()
            .min(1, "Content cannot be empty.")
            .max(5000, "Content must be at most 5000 characters.")
            .optional(),
        category: z
            .enum(NOTICE_CATEGORIES, { message: "Invalid notice category." })
            .optional(),
        targetAudience: z
            .enum(NOTICE_AUDIENCES, { message: "Invalid target audience." })
            .optional(),
        classIds: z.array(classIdSchema).optional(),
        status: z
            .enum(NOTICE_STATUSES, { message: "Invalid status." })
            .optional(),
        publishAt: optionalDateKeySchema,
        expiryDate: optionalDateKeySchema,
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const listNoticesQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    category: z.enum(["all", ...NOTICE_CATEGORIES]).default("all"),
    targetAudience: z.enum(["all", ...NOTICE_AUDIENCES]).default("all"),
    status: z.enum(["all", ...NOTICE_STATUSES]).default("all"),
    includeExpired: z
        .enum(["true", "false"])
        .optional()
        .transform((v) => v === "true"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z
        .enum(["publishAt", "createdAt", "title", "expiryDate"])
        .default("publishAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateNoticeInput = z.infer<typeof createNoticeSchema>;
export type UpdateNoticeInput = z.infer<typeof updateNoticeSchema>;
export type ListNoticesQuery = z.infer<typeof listNoticesQuerySchema>;
