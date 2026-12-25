import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as timetableService from "./timetable.service.js";
import {
    createTimetableSchema,
    listTimetableQuerySchema,
    timetableObjectIdSchema,
    updateTimetableSchema,
} from "./timetable.validation.js";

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

        const data = await timetableService.getTimetableFormOptions(req.user);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

export const listTimetable = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listTimetableQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const entries = await timetableService.listTimetable(
            req.user,
            parsed.data
        );
        res.status(200).json({ success: true, data: entries });
    } catch (error) {
        next(error);
    }
};

export const createTimetableEntry = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createTimetableSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const entry = await timetableService.createTimetableEntry(
            req.user,
            parsed.data
        );
        res.status(201).json({
            success: true,
            message: "Timetable entry created successfully.",
            data: entry,
        });
    } catch (error) {
        next(error);
    }
};

export const updateTimetableEntry = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = timetableObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid timetable entry ID format.", 400));
        }

        const parsedBody = updateTimetableSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const entry = await timetableService.updateTimetableEntry(
            parsedId.data,
            parsedBody.data
        );
        res.status(200).json({
            success: true,
            message: "Timetable entry updated successfully.",
            data: entry,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteTimetableEntry = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = timetableObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid timetable entry ID format.", 400));
        }

        await timetableService.deleteTimetableEntry(parsedId.data);
        res.status(200).json({
            success: true,
            message: "Timetable entry deleted successfully.",
        });
    } catch (error) {
        next(error);
    }
};
