import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as noticesService from "./notices.service.js";
import {
    createNoticeSchema,
    listNoticesQuerySchema,
    noticeObjectIdSchema,
    updateNoticeSchema,
} from "./notices.validation.js";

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

        const data = await noticesService.getNoticeFormOptions();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

export const createNotice = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createNoticeSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const notice = await noticesService.createNotice(req.user, parsed.data);
        res.status(201).json({
            success: true,
            message: "Notice created successfully.",
            data: notice,
        });
    } catch (error) {
        next(error);
    }
};

export const listNotices = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listNoticesQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await noticesService.listNotices(req.user, parsed.data);
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

export const getNoticeById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = noticeObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid notice ID format.", 400));
        }

        const notice = await noticesService.getNoticeByIdForUser(
            req.user,
            parsedId.data
        );
        res.status(200).json({ success: true, data: notice });
    } catch (error) {
        next(error);
    }
};

export const updateNotice = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = noticeObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid notice ID format.", 400));
        }

        const parsedBody = updateNoticeSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const notice = await noticesService.updateNotice(
            req.user,
            parsedId.data,
            parsedBody.data
        );
        res.status(200).json({
            success: true,
            message: "Notice updated successfully.",
            data: notice,
        });
    } catch (error) {
        next(error);
    }
};

export const publishNotice = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = noticeObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid notice ID format.", 400));
        }

        const notice = await noticesService.publishNotice(
            req.user,
            parsedId.data
        );
        res.status(200).json({
            success: true,
            message: "Notice published successfully.",
            data: notice,
        });
    } catch (error) {
        next(error);
    }
};

export const archiveNotice = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = noticeObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid notice ID format.", 400));
        }

        const notice = await noticesService.archiveNotice(
            req.user,
            parsedId.data
        );
        res.status(200).json({
            success: true,
            message: "Notice archived successfully.",
            data: notice,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteNotice = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = noticeObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid notice ID format.", 400));
        }

        await noticesService.deleteNotice(req.user, parsedId.data);
        res.status(200).json({
            success: true,
            message: "Notice deleted successfully.",
        });
    } catch (error) {
        next(error);
    }
};
