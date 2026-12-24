import { ObjectId } from "mongodb";
import { z } from "zod";

export const teacherObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid teacher ID format.",
    });

const userIdFieldSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid userId format.",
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

export const employmentStatusSchema = z.enum([
    "full-time",
    "part-time",
    "contract",
]);

export const createTeacherSchema = z.object({
    userId: userIdFieldSchema,
    employeeId: z
        .string()
        .trim()
        .min(1, "Employee ID is required.")
        .max(50, "Employee ID must be at most 50 characters."),
    designation: optionalTrimmedString(100),
    qualification: optionalTrimmedString(150),
    phoneNumber: optionalTrimmedString(30),
    address: optionalTrimmedString(300),
    joiningDate: optionalDateSchema,
    employmentStatus: employmentStatusSchema.default("full-time"),
});

export const updateTeacherSchema = z
    .object({
        employeeId: z
            .string()
            .trim()
            .min(1, "Employee ID cannot be empty.")
            .max(50, "Employee ID must be at most 50 characters.")
            .optional(),
        designation: optionalTrimmedString(100),
        qualification: optionalTrimmedString(150),
        phoneNumber: optionalTrimmedString(30),
        address: optionalTrimmedString(300),
        joiningDate: optionalDateSchema,
        employmentStatus: employmentStatusSchema.optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const updateTeacherStatusSchema = z.object({
    isActive: z.boolean(),
});

export const listTeachersQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    status: z.enum(["all", "active", "inactive"]).default("all"),
    employmentStatus: z
        .enum(["all", "full-time", "part-time", "contract"])
        .default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z
        .enum(["name", "employeeId", "joiningDate", "createdAt"])
        .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;
export type UpdateTeacherStatusInput = z.infer<typeof updateTeacherStatusSchema>;
export type ListTeachersQuery = z.infer<typeof listTeachersQuerySchema>;
