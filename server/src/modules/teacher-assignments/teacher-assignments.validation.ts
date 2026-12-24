import { ObjectId } from "mongodb";
import { z } from "zod";

export const assignmentObjectIdSchema = z
    .string()
    .trim()
    .refine((val) => ObjectId.isValid(val), {
        message: "Invalid assignment ID format.",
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

export const createTeacherAssignmentSchema = z.object({
    teacherId: requiredObjectId("teacherId"),
    classId: requiredObjectId("classId"),
    sectionId: requiredObjectId("sectionId"),
    subjectId: requiredObjectId("subjectId"),
});

export const updateTeacherAssignmentSchema = z
    .object({
        teacherId: requiredObjectId("teacherId").optional(),
        classId: requiredObjectId("classId").optional(),
        sectionId: requiredObjectId("sectionId").optional(),
        subjectId: requiredObjectId("subjectId").optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "At least one field must be provided to update.",
    });

export const listTeacherAssignmentsQuerySchema = z.object({
    search: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val && val.length > 0 ? val : undefined)),
    teacherId: optionalObjectIdFilter("teacherId"),
    classId: optionalObjectIdFilter("classId"),
    sectionId: optionalObjectIdFilter("sectionId"),
    subjectId: optionalObjectIdFilter("subjectId"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z
        .enum(["createdAt", "teacherName", "className", "subjectName"])
        .default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateTeacherAssignmentInput = z.infer<
    typeof createTeacherAssignmentSchema
>;
export type UpdateTeacherAssignmentInput = z.infer<
    typeof updateTeacherAssignmentSchema
>;
export type ListTeacherAssignmentsQuery = z.infer<
    typeof listTeacherAssignmentsQuerySchema
>;
