import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as sectionService from "./sections.service.js";
import {
    createSectionSchema,
    listSectionsQuerySchema,
    sectionObjectIdSchema,
    updateSectionSchema,
    updateSectionStatusSchema,
} from "./sections.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const createSection = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createSectionSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const created = await sectionService.createSection(parsed.data);

        res.status(201).json({
            success: true,
            message: "Section created successfully.",
            data: created,
        });
    } catch (error) {
        next(error);
    }
};

export const listSections = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = listSectionsQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await sectionService.listSections(parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getSectionById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = sectionObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid section ID format.", 400));
        }

        const item = await sectionService.getSectionById(parsedId.data);

        res.status(200).json({
            success: true,
            data: item,
        });
    } catch (error) {
        next(error);
    }
};

export const updateSection = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = sectionObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid section ID format.", 400));
        }

        const parsedBody = updateSectionSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await sectionService.updateSection(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Section updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const updateSectionStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = sectionObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid section ID format.", 400));
        }

        const parsedBody = updateSectionStatusSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await sectionService.updateSectionStatus(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: parsedBody.data.isActive
                ? "Section activated successfully."
                : "Section deactivated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};
