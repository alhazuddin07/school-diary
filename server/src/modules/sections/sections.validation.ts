import { ObjectId } from "mongodb";
import { z } from "zod";

export const sectionObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid section ID format.",
    });

const classIdFieldSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid classId format.",
    });

export const createSectionSchema = z.object({
    classId: classIdFieldSchema,
    name: z
        .string()
        .trim()
        .min(1, "Section name is required.")
        .max(50, "Section name must be at most 50 characters."),
});

export const updateSectionSchema = z
    .object({
        classId: classIdFieldSchema.optional(),
        name: z
            .string()
            .trim()
            .min(1, "Section name cannot be empty.")
            .max(50, "Section name must be at most 50 characters.")
            .optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const updateSectionStatusSchema = z.object({
    isActive: z.boolean(),
});

export const listSectionsQuerySchema = z.object({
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
    sortBy: z.enum(["name", "className", "createdAt"]).default("name"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type UpdateSectionInput = z.infer<typeof updateSectionSchema>;
export type UpdateSectionStatusInput = z.infer<typeof updateSectionStatusSchema>;
export type ListSectionsQuery = z.infer<typeof listSectionsQuerySchema>;
