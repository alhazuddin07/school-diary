import { ObjectId } from "mongodb";
import { z } from "zod";

export const objectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid ID format.",
    });

const optionalDateSchema = z
    .union([z.string(), z.date()])
    .optional()
    .nullable()
    .transform((val, ctx) => {
        if (val === undefined || val === null || val === "") {
            return undefined;
        }
        const parsed = val instanceof Date ? val : new Date(val);
        if (Number.isNaN(parsed.getTime())) {
            ctx.addIssue({
                code: "custom",
                message: "Invalid date format.",
            });
            return z.NEVER;
        }
        return parsed;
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

export const createStudentSchema = z.object({
    userId: objectIdSchema,
    studentId: z
        .string()
        .trim()
        .min(1, "Student ID is required.")
        .max(50, "Student ID must be at most 50 characters."),
    classId: objectIdSchema,
    sectionId: objectIdSchema,
    rollNumber: z.coerce
        .number()
        .int("Roll number must be a whole number.")
        .positive("Roll number must be greater than 0."),
    dateOfBirth: optionalDateSchema,
    gender: optionalTrimmedString(30),
    address: optionalTrimmedString(300),
    admissionDate: optionalDateSchema,
});

export const updateStudentSchema = z
    .object({
        studentId: z
            .string()
            .trim()
            .min(1, "Student ID cannot be empty.")
            .max(50, "Student ID must be at most 50 characters.")
            .optional(),
        classId: objectIdSchema.optional(),
        sectionId: objectIdSchema.optional(),
        rollNumber: z.coerce
            .number()
            .int("Roll number must be a whole number.")
            .positive("Roll number must be greater than 0.")
            .optional(),
        dateOfBirth: optionalDateSchema,
        gender: optionalTrimmedString(30),
        address: optionalTrimmedString(300),
        admissionDate: optionalDateSchema,
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const updateStudentStatusSchema = z.object({
    isActive: z.boolean(),
});

export const listStudentsQuerySchema = z.object({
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
    sectionId: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined))
        .refine((val) => !val || ObjectId.isValid(val), {
            message: "Invalid sectionId format.",
        }),
    status: z.enum(["all", "active", "inactive"]).default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z
        .enum(["name", "studentId", "rollNumber", "admissionDate", "createdAt"])
        .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
export type UpdateStudentStatusInput = z.infer<typeof updateStudentStatusSchema>;
export type ListStudentsQuery = z.infer<typeof listStudentsQuerySchema>;
