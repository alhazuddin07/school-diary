import { ObjectId } from "mongodb";
import { z } from "zod";

export const diaryObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid diary entry ID format.",
    });

const requiredObjectId = (label: string) =>
    z
        .string()
        .trim()
        .refine((val) => ObjectId.isValid(val), {
            message: `Invalid ${label} format.`,
        });

const optionalObjectIdFilter = (label: string) =>
    z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined))
        .refine((val) => !val || ObjectId.isValid(val), {
            message: `Invalid ${label} format.`,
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

const optionalText = (maxLen: number) =>
    z
        .string()
        .trim()
        .max(maxLen)
        .optional()
        .nullable()
        .transform((val) => {
            if (val === undefined || val === null || val === "") {
                return undefined;
            }
            return val;
        });

export const createDailyDiarySchema = z.object({
    teacherId: optionalObjectIdFilter("teacherId"),
    classId: requiredObjectId("classId"),
    sectionId: requiredObjectId("sectionId"),
    subjectId: requiredObjectId("subjectId"),
    date: dateKeySchema,
    title: z
        .string()
        .trim()
        .min(1, "Lesson/topic title is required.")
        .max(150, "Title must be at most 150 characters."),
    content: z
        .string()
        .trim()
        .min(1, "Lesson description is required.")
        .max(3000, "Description must be at most 3000 characters."),
    classwork: z
        .string()
        .trim()
        .min(1, "Classwork is required.")
        .max(2000, "Classwork must be at most 2000 characters."),
    homeworkInstructions: optionalText(2000),
    notes: optionalText(1000),
});

export const updateDailyDiarySchema = z
    .object({
        classId: requiredObjectId("classId").optional(),
        sectionId: requiredObjectId("sectionId").optional(),
        subjectId: requiredObjectId("subjectId").optional(),
        date: dateKeySchema.optional(),
        title: z
            .string()
            .trim()
            .min(1, "Title cannot be empty.")
            .max(150, "Title must be at most 150 characters.")
            .optional(),
        content: z
            .string()
            .trim()
            .min(1, "Lesson description cannot be empty.")
            .max(3000, "Description must be at most 3000 characters.")
            .optional(),
        classwork: z
            .string()
            .trim()
            .min(1, "Classwork cannot be empty.")
            .max(2000, "Classwork must be at most 2000 characters.")
            .optional(),
        homeworkInstructions: optionalText(2000),
        notes: optionalText(1000),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const listDailyDiariesQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    classId: optionalObjectIdFilter("classId"),
    sectionId: optionalObjectIdFilter("sectionId"),
    subjectId: optionalObjectIdFilter("subjectId"),
    teacherId: optionalObjectIdFilter("teacherId"),
    studentId: optionalObjectIdFilter("studentId"),
    date: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined))
        .refine((val) => !val || dateKeySchema.safeParse(val).success, {
            message: "date must be a valid YYYY-MM-DD date.",
        }),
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
    sortBy: z.enum(["date", "title", "createdAt"]).default("date"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateDailyDiaryInput = z.infer<typeof createDailyDiarySchema>;
export type UpdateDailyDiaryInput = z.infer<typeof updateDailyDiarySchema>;
export type ListDailyDiariesQuery = z.infer<typeof listDailyDiariesQuerySchema>;
