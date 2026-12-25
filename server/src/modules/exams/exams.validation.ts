import { ObjectId } from "mongodb";
import { z } from "zod";

import { EXAM_STATUSES, EXAM_TYPES } from "./exams.types.js";

export const examObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid exam ID format.",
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
        .nullable()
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
        { message: "Exam date must be a valid YYYY-MM-DD date." }
    );

export const createExamSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Exam title is required.")
            .max(150, "Title must be at most 150 characters."),
        examType: z.enum(EXAM_TYPES, { message: "Invalid exam type." }),
        classId: requiredObjectId("classId"),
        sectionId: optionalObjectId("sectionId"),
        subjectIds: z
            .array(requiredObjectId("subjectId"))
            .min(1, "Please select at least one subject."),
        examDate: dateKeySchema,
        totalMarks: z.coerce
            .number({ message: "Total marks must be a valid number." })
            .finite("Total marks must be a valid number.")
            .gt(0, "Total marks must be greater than zero.")
            .max(1000, "Total marks cannot exceed 1000."),
        passMarks: z.coerce
            .number({ message: "Pass marks must be a valid number." })
            .finite("Pass marks must be a valid number.")
            .min(0, "Pass marks cannot be negative."),
        status: z.enum(["draft", "scheduled"]).default("scheduled"),
    })
    .refine((data) => data.passMarks <= data.totalMarks, {
        message: "Pass marks cannot exceed total marks.",
    });

export const updateExamSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Title cannot be empty.")
            .max(150, "Title must be at most 150 characters.")
            .optional(),
        examType: z
            .enum(EXAM_TYPES, { message: "Invalid exam type." })
            .optional(),
        classId: requiredObjectId("classId").optional(),
        sectionId: optionalObjectId("sectionId"),
        subjectIds: z
            .array(requiredObjectId("subjectId"))
            .min(1, "At least one subject is required.")
            .optional(),
        examDate: dateKeySchema.optional(),
        totalMarks: z.coerce
            .number({ message: "Total marks must be a valid number." })
            .finite("Total marks must be a valid number.")
            .gt(0, "Total marks must be greater than zero.")
            .max(1000, "Total marks cannot exceed 1000.")
            .optional(),
        passMarks: z.coerce
            .number({ message: "Pass marks must be a valid number." })
            .finite("Pass marks must be a valid number.")
            .min(0, "Pass marks cannot be negative.")
            .optional(),
        status: z
            .enum(EXAM_STATUSES, { message: "Invalid status." })
            .optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const saveResultSchema = z.object({
    studentId: requiredObjectId("studentId"),
    subjectId: requiredObjectId("subjectId"),
    marksObtained: z.coerce
        .number({ message: "Obtained marks must be a valid number." })
        .finite("Obtained marks must be a valid number.")
        .min(0, "Obtained marks cannot be negative."),
    feedback: z
        .string()
        .trim()
        .max(1000, "Feedback must be at most 1000 characters.")
        .optional(),
});

export const listExamsQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    classId: optionalObjectId("classId"),
    sectionId: optionalObjectId("sectionId"),
    examType: z.enum(["all", ...EXAM_TYPES]).default("all"),
    status: z.enum(["all", ...EXAM_STATUSES]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z.enum(["examDate", "title", "createdAt"]).default("examDate"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
export type UpdateExamInput = z.infer<typeof updateExamSchema>;
export type SaveResultInput = z.infer<typeof saveResultSchema>;
export type ListExamsQuery = z.infer<typeof listExamsQuerySchema>;
