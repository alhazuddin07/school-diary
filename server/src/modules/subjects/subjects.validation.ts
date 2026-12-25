import { ObjectId } from "mongodb";
import { z } from "zod";

export const subjectObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid subject ID format.",
    });

const classIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid class ID format.",
    });

export const createSubjectSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Subject name is required.")
        .max(100, "Subject name must be at most 100 characters."),
    code: z
        .string()
        .trim()
        .min(1, "Subject code is required.")
        .max(30, "Subject code must be at most 30 characters."),
});

export const updateSubjectSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, "Subject name cannot be empty.")
            .max(100, "Subject name must be at most 100 characters.")
            .optional(),
        code: z
            .string()
            .trim()
            .min(1, "Subject code cannot be empty.")
            .max(30, "Subject code must be at most 30 characters.")
            .optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const updateSubjectStatusSchema = z.object({
    isActive: z.boolean(),
});

export const assignSubjectClassesSchema = z.object({
    classIds: z.array(classIdSchema, {
        message: "classIds must be an array of valid class IDs.",
    }),
});

export const listSubjectsQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    classId: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined))
        .refine((val) => !val || ObjectId.isValid(val), {
            message: "Invalid classId format.",
        }),
    status: z.enum(["all", "active", "inactive"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z.enum(["name", "code", "createdAt"]).default("name"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;
export type UpdateSubjectStatusInput = z.infer<typeof updateSubjectStatusSchema>;
export type AssignSubjectClassesInput = z.infer<
    typeof assignSubjectClassesSchema
>;
export type ListSubjectsQuery = z.infer<typeof listSubjectsQuerySchema>;
