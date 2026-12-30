import { ObjectId } from "mongodb";
import { z } from "zod";

const optionalObjectId = (label: string) =>
    z
        .string()
        .trim()
        .refine((val) => val === "" || ObjectId.isValid(val), {
            message: `Invalid ${label} format.`,
        })
        .transform((val) => (val === "" ? undefined : val));

const optionalDateKey = (label: string) =>
    z
        .string()
        .trim()
        .refine(
            (val) => {
                if (val === "") return true;
                if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
                const parsed = new Date(`${val}T00:00:00.000Z`);
                return (
                    !Number.isNaN(parsed.getTime()) &&
                    parsed.toISOString().slice(0, 10) === val
                );
            },
            { message: `${label} must be a valid YYYY-MM-DD date.` }
        )
        .transform((val) => (val === "" ? undefined : val));

export const attendanceReportQuerySchema = z
    .object({
        startDate: optionalDateKey("Start date").optional(),
        endDate: optionalDateKey("End date").optional(),
        classId: optionalObjectId("classId").optional(),
        sectionId: optionalObjectId("sectionId").optional(),
    })
    .refine(
        (data) =>
            !data.startDate || !data.endDate || data.endDate >= data.startDate,
        {
            message: "End date cannot be earlier than start date.",
            path: ["endDate"],
        }
    );

export const academicReportQuerySchema = z.object({
    examId: optionalObjectId("examId").optional(),
    classId: optionalObjectId("classId").optional(),
    sectionId: optionalObjectId("sectionId").optional(),
});

export type AttendanceReportQuery = z.infer<typeof attendanceReportQuerySchema>;
export type AcademicReportQuery = z.infer<typeof academicReportQuerySchema>;
