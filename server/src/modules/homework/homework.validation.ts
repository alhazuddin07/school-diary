import { ObjectId } from "mongodb";
import { z } from "zod";

export const homeworkObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid homework ID format.",
    });

export const submissionObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid submission ID format.",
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

export const createHomeworkSchema = z
    .object({
        teacherId: optionalObjectIdFilter("teacherId"),
        classId: requiredObjectId("classId"),
        sectionId: requiredObjectId("sectionId"),
        subjectId: requiredObjectId("subjectId"),
        title: z
            .string()
            .trim()
            .min(1, "Homework title is required.")
            .max(150, "Title must be at most 150 characters."),
        description: z
            .string()
            .trim()
            .min(1, "Homework description is required.")
            .max(3000, "Description must be at most 3000 characters."),
        assignedDate: dateKeySchema,
        dueDate: dateKeySchema,
    })
    .refine((data) => data.dueDate >= data.assignedDate, {
        message: "Due date cannot be earlier than assigned date.",
    });

export const updateHomeworkSchema = z
    .object({
        classId: requiredObjectId("classId").optional(),
        sectionId: requiredObjectId("sectionId").optional(),
        subjectId: requiredObjectId("subjectId").optional(),
        title: z
            .string()
            .trim()
            .min(1, "Title cannot be empty.")
            .max(150, "Title must be at most 150 characters.")
            .optional(),
        description: z
            .string()
            .trim()
            .min(1, "Description cannot be empty.")
            .max(3000, "Description must be at most 3000 characters.")
            .optional(),
        assignedDate: dateKeySchema.optional(),
        dueDate: dateKeySchema.optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const submitHomeworkSchema = z.object({
    content: z
        .string()
        .trim()
        .min(1, "Submission response is required.")
        .max(5000, "Submission must be at most 5000 characters."),
});

export const evaluateSubmissionSchema = z
    .object({
        marks: z.coerce
            .number({ message: "Obtained marks must be a valid number." })
            .finite("Obtained marks must be a valid number.")
            .min(0, "Obtained marks cannot be negative."),
        maxMarks: z.coerce
            .number({ message: "Maximum marks must be a valid number." })
            .finite("Maximum marks must be a valid number.")
            .gt(0, "Maximum marks must be greater than zero."),
        feedback: z
            .string()
            .trim()
            .max(2000, "Feedback must be at most 2000 characters.")
            .optional(),
    })
    .refine((data) => data.marks <= data.maxMarks, {
        message: "Obtained marks cannot exceed maximum marks.",
    });

export const returnSubmissionSchema = z.object({
    feedback: z
        .string()
        .trim()
        .min(1, "Feedback is required when returning homework for revision.")
        .max(2000, "Feedback must be at most 2000 characters."),
});

export const listHomeworkQuerySchema = z.object({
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
    status: z
        .enum(["all", "upcoming", "overdue", "submitted", "pending"])
        .default("all"),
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
    sortBy: z
        .enum(["dueDate", "assignedDate", "title", "createdAt"])
        .default("dueDate"),
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type CreateHomeworkInput = z.infer<typeof createHomeworkSchema>;
export type UpdateHomeworkInput = z.infer<typeof updateHomeworkSchema>;
export type SubmitHomeworkInput = z.infer<typeof submitHomeworkSchema>;
export type EvaluateSubmissionInput = z.infer<typeof evaluateSubmissionSchema>;
export type ReturnSubmissionInput = z.infer<typeof returnSubmissionSchema>;
export type ListHomeworkQuery = z.infer<typeof listHomeworkQuerySchema>;
