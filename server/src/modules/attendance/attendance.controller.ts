import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as attendanceService from "./attendance.service.js";
import {
    attendanceObjectIdSchema,
    attendanceReportQuerySchema,
    attendanceSheetQuerySchema,
    createAttendanceSchema,
    listAttendanceQuerySchema,
    updateAttendanceSchema,
} from "./attendance.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const getFormOptions = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const data = await attendanceService.getAttendanceFormOptions(req.user);

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const getAttendanceSheet = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = attendanceSheetQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const data = await attendanceService.getAttendanceSheet(
            req.user,
            parsed.data
        );

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createAttendance = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createAttendanceSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const created = await attendanceService.createAttendance(
            req.user,
            parsed.data
        );

        res.status(201).json({
            success: true,
            message: "Attendance marked successfully.",
            data: created,
        });
    } catch (error) {
        next(error);
    }
};

export const updateAttendance = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = attendanceObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid attendance ID format.", 400));
        }

        const parsedBody = updateAttendanceSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await attendanceService.updateAttendance(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Attendance updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const listAttendance = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listAttendanceQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await attendanceService.listAttendance(
            req.user,
            parsed.data
        );

        res.status(200).json({
            success: true,
            data: result,
        });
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
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = attendanceReportQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await attendanceService.getAttendanceReport(
            req.user,
            parsed.data
        );

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};
