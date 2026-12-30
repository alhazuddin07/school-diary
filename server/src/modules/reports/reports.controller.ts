import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as reportService from "./reports.service.js";
import {
    academicReportQuerySchema,
    attendanceReportQuerySchema,
} from "./reports.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const getFormOptions = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const data = await reportService.getReportFormOptions();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

export const getAttendanceReport = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = attendanceReportQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const data = await reportService.getAttendanceReport(parsed.data);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

export const getAcademicReport = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = academicReportQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const data = await reportService.getAcademicPerformanceReport(
            parsed.data
        );
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

export const getStudentOverviewReport = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const data = await reportService.getStudentOverviewReport();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};
