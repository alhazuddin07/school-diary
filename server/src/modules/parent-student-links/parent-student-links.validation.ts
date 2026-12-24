import { ObjectId } from "mongodb";
import { z } from "zod";

export const linkObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid link ID format.",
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

export const relationshipSchema = z.enum([
    "father",
    "mother",
    "guardian",
    "other",
]);

export const createParentStudentLinkSchema = z.object({
    parentId: requiredObjectId("parentId"),
    studentId: requiredObjectId("studentId"),
    relationship: relationshipSchema,
    isPrimary: z.boolean().default(false),
    isEmergencyContact: z.boolean().default(false),
});

export const updateParentStudentLinkSchema = z
    .object({
        relationship: relationshipSchema.optional(),
        isPrimary: z.boolean().optional(),
        isEmergencyContact: z.boolean().optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const listParentStudentLinksQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    parentId: optionalObjectIdFilter("parentId"),
    studentId: optionalObjectIdFilter("studentId"),
    relationship: z
        .enum(["all", "father", "mother", "guardian", "other"])
        .default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z
        .enum(["createdAt", "parentName", "studentName"])
        .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateParentStudentLinkInput = z.infer<
    typeof createParentStudentLinkSchema
>;
export type UpdateParentStudentLinkInput = z.infer<
    typeof updateParentStudentLinkSchema
>;
export type ListParentStudentLinksQuery = z.infer<
    typeof listParentStudentLinksQuerySchema
>;
