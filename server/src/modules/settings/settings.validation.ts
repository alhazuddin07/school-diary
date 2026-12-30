import { z } from "zod";

import {
    DATE_FORMATS,
    DEFAULT_ATTENDANCE_STATUSES,
} from "./settings.types.js";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const validTimezone = (tz: string): boolean => {
    try {
        Intl.DateTimeFormat(undefined, { timeZone: tz });
        return true;
    } catch {
        return false;
    }
};

export const updateSettingsSchema = z.object({
    schoolInfo: z
        .object({
            schoolName: z
                .string()
                .trim()
                .min(1, "School name is required.")
                .max(150, "School name must be at most 150 characters."),
            address: z
                .string()
                .trim()
                .min(1, "School address is required.")
                .max(300, "Address must be at most 300 characters."),
            contactEmail: z
                .string()
                .trim()
                .email("Please enter a valid contact email address.")
                .max(150),
            phoneNumber: z
                .string()
                .trim()
                .min(5, "Phone number must be at least 5 characters.")
                .max(30, "Phone number must be at most 30 characters."),
        })
        .optional(),
    academic: z
        .object({
            currentAcademicYear: z
                .string()
                .trim()
                .min(4, "Academic year must be at least 4 characters.")
                .max(20),
            academicSession: z
                .string()
                .trim()
                .min(1, "Academic session is required.")
                .max(60),
            gradingSystemLabel: z
                .string()
                .trim()
                .min(1, "Grading system label is required.")
                .max(80),
            defaultPassPercentage: z.coerce
                .number()
                .min(1, "Pass percentage must be at least 1.")
                .max(100, "Pass percentage cannot exceed 100."),
        })
        .optional(),
    attendance: z
        .object({
            schoolStartTime: z
                .string()
                .trim()
                .regex(timeRegex, "School start time must be in HH:MM format."),
            lateThresholdMinutes: z.coerce
                .number()
                .int()
                .min(0, "Late threshold cannot be negative.")
                .max(180, "Late threshold cannot exceed 180 minutes."),
            countLateAsPresent: z.boolean(),
            defaultStatus: z.enum(DEFAULT_ATTENDANCE_STATUSES),
        })
        .optional(),
    system: z
        .object({
            timezone: z
                .string()
                .trim()
                .min(1, "Timezone is required.")
                .refine(validTimezone, {
                    message: "Invalid IANA timezone identifier.",
                }),
            dateFormat: z.enum(DATE_FORMATS),
            maintenanceMode: z.boolean(),
        })
        .optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
