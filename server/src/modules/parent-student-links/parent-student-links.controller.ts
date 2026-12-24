import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as linkService from "./parent-student-links.service.js";
import {
    createParentStudentLinkSchema,
    linkObjectIdSchema,
    listParentStudentLinksQuerySchema,
    updateParentStudentLinkSchema,
} from "./parent-student-links.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const getFormOptions = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const data = await linkService.getLinkFormOptions();

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createLink = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createParentStudentLinkSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const link = await linkService.createLink(parsed.data);

        res.status(201).json({
            success: true,
            message: "Parent-student link created successfully.",
            data: link,
        });
    } catch (error) {
        next(error);
    }
};

export const listLinks = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = listParentStudentLinksQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await linkService.listLinks(parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getLinkById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = linkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid link ID format.", 400));
        }

        const link = await linkService.getLinkById(parsedId.data);

        res.status(200).json({
            success: true,
            data: link,
        });
    } catch (error) {
        next(error);
    }
};

export const updateLink = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = linkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid link ID format.", 400));
        }

        const parsedBody = updateParentStudentLinkSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const link = await linkService.updateLink(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Parent-student link updated successfully.",
            data: link,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteLink = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = linkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid link ID format.", 400));
        }

        await linkService.deleteLink(parsedId.data);

        res.status(200).json({
            success: true,
            message: "Parent-student link removed successfully.",
        });
    } catch (error) {
        next(error);
    }
};
