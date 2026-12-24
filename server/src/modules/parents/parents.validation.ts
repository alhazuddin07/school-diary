import { ObjectId } from "mongodb";
import { z } from "zod";

export const parentObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid parent ID format.",
    });

const userIdFieldSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid userId format.",
    });

const optionalTrimmedString = (maxLen: number) =>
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

export const createParentSchema = z.object({
    userId: userIdFieldSchema,
    phoneNumber: z
        .string()
        .trim()
        .min(1, "Phone number is required.")
        .max(30, "Phone number must be at most 30 characters."),
    address: z
        .string()
        .trim()
        .min(1, "Address is required.")
        .max(300, "Address must be at most 300 characters."),
    occupation: optionalTrimmedString(100),
});

export const updateParentSchema = z
    .object({
        phoneNumber: z
            .string()
            .trim()
            .min(1, "Phone number cannot be empty.")
            .max(30, "Phone number must be at most 30 characters.")
            .optional(),
        address: z
            .string()
            .trim()
            .min(1, "Address cannot be empty.")
            .max(300, "Address must be at most 300 characters.")
            .optional(),
        occupation: optionalTrimmedString(100),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const updateParentStatusSchema = z.object({
    isActive: z.boolean(),
});

export const listParentsQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    status: z.enum(["all", "active", "inactive"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z.enum(["name", "createdAt"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateParentInput = z.infer<typeof createParentSchema>;
export type UpdateParentInput = z.infer<typeof updateParentSchema>;
export type UpdateParentStatusInput = z.infer<typeof updateParentStatusSchema>;
export type ListParentsQuery = z.infer<typeof listParentsQuerySchema>;
