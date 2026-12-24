import { ObjectId } from "mongodb";
import { z } from "zod";

export const attendanceObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid attendance ID format.",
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

export const attendanceStatusSchema = z.enum([
    "present",
    "absent",
    "late",
    "excused",
]);

const optionalRemarksSchema = z
    .string()
    .trim()
    .max(300, "Remarks must be at most 300 characters.")
    .optional()
    .nullable()
    .transform((val) => {
        if (val === undefined || val === null || val === "") {
            return undefined;
        }
        return val;
    });

export const singleAttendanceRecordSchema = z.object({
    studentId: requiredObjectId("studentId"),
    classId: requiredObjectId("classId"),
    sectionId: requiredObjectId("sectionId"),
    date: dateKeySchema,
    status: attendanceStatusSchema,
    remarks: optionalRemarksSchema,
});

export const bulkAttendanceSchema = z.object({
    classId: requiredObjectId("classId"),
    sectionId: requiredObjectId("sectionId"),
    date: dateKeySchema,
    records: z
        .array(
            z.object({
                studentId: requiredObjectId("studentId"),
                status: attendanceStatusSchema,
                remarks: optionalRemarksSchema,
            })
        )
        .min(1, "At least one student attendance record is required.")
        .max(200, "Cannot mark more than 200 students at once."),
});

export const createAttendanceSchema = z.union([
    singleAttendanceRecordSchema,
    bulkAttendanceSchema,
]);

export const updateAttendanceSchema = z
    .object({
        status: attendanceStatusSchema.optional(),
        remarks: optionalRemarksSchema,
    })
    .refine(
        (data) => data.status !== undefined || data.remarks !== undefined,
        {
            message: "At least status or remarks must be provided to update.",
        }
    );

export const attendanceSheetQuerySchema = z.object({
    classId: requiredObjectId("classId"),
    sectionId: requiredObjectId("sectionId"),
    date: dateKeySchema,
});

export const listAttendanceQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    classId: optionalObjectIdFilter("classId"),
    sectionId: optionalObjectIdFilter("sectionId"),
    studentId: optionalObjectIdFilter("studentId"),
    status: z
        .enum(["all", "present", "absent", "late", "excused"])
        .default("all"),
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
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const attendanceReportQuerySchema = z.object({
    classId: optionalObjectIdFilter("classId"),
    sectionId: optionalObjectIdFilter("sectionId"),
    studentId: optionalObjectIdFilter("studentId"),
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
});

export type CreateAttendanceInput = z.infer<typeof createAttendanceSchema>;
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;
export type AttendanceSheetQuery = z.infer<typeof attendanceSheetQuerySchema>;
export type ListAttendanceQuery = z.infer<typeof listAttendanceQuerySchema>;
export type AttendanceReportQuery = z.infer<typeof attendanceReportQuerySchema>;
