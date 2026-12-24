import { ObjectId } from "mongodb";
import { z } from "zod";

export const classObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid class ID format.",
    });

export const createClassSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Class name is required.")
        .max(100, "Class name must be at most 100 characters."),
    academicYear: z
        .string()
        .trim()
        .min(1, "Academic year is required.")
        .max(30, "Academic year must be at most 30 characters."),
});

export const updateClassSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, "Class name cannot be empty.")
            .max(100, "Class name must be at most 100 characters.")
            .optional(),
        academicYear: z
            .string()
            .trim()
            .min(1, "Academic year cannot be empty.")
            .max(30, "Academic year must be at most 30 characters.")
            .optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const updateClassStatusSchema = z.object({
    isActive: z.boolean(),
});

export const listClassesQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    academicYear: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    status: z.enum(["all", "active", "inactive"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z
        .enum(["name", "academicYear", "createdAt"])
        .default("name"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
export type UpdateClassStatusInput = z.infer<typeof updateClassStatusSchema>;
export type ListClassesQuery = z.infer<typeof listClassesQuerySchema>;
