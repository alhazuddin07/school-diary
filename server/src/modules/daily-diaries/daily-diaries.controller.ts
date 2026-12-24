import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as diaryService from "./daily-diaries.service.js";
import {
    createDailyDiarySchema,
    diaryObjectIdSchema,
    listDailyDiariesQuerySchema,
    updateDailyDiarySchema,
} from "./daily-diaries.validation.js";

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

        const data = await diaryService.getDailyDiaryFormOptions(req.user);

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createDailyDiary = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createDailyDiarySchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const entry = await diaryService.createDailyDiary(
            req.user,
            parsed.data
        );

        res.status(201).json({
            success: true,
            message: "Diary entry created successfully.",
            data: entry,
        });
    } catch (error) {
        next(error);
    }
};

export const listDailyDiaries = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listDailyDiariesQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await diaryService.listDailyDiaries(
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

export const updateDailyDiary = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = diaryObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid diary entry ID format.", 400));
        }

        const parsedBody = updateDailyDiarySchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const entry = await diaryService.updateDailyDiary(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Diary entry updated successfully.",
            data: entry,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteDailyDiary = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = diaryObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid diary entry ID format.", 400));
        }

        await diaryService.deleteDailyDiary(req.user, parsedId.data);

        res.status(200).json({
            success: true,
            message: "Diary entry deleted successfully.",
        });
    } catch (error) {
        next(error);
    }
};
