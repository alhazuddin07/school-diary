import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as classService from "./classes.service.js";
import {
    classObjectIdSchema,
    createClassSchema,
    listClassesQuerySchema,
    updateClassSchema,
    updateClassStatusSchema,
} from "./classes.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const createClass = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createClassSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const created = await classService.createClass(parsed.data);

        res.status(201).json({
            success: true,
            message: "Class created successfully.",
            data: created,
        });
    } catch (error) {
        next(error);
    }
};

export const listClasses = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = listClassesQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await classService.listClasses(parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getClassById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = classObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid class ID format.", 400));
        }

        const item = await classService.getClassById(parsedId.data);

        res.status(200).json({
            success: true,
            data: item,
        });
    } catch (error) {
        next(error);
    }
};

export const updateClass = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = classObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid class ID format.", 400));
        }

        const parsedBody = updateClassSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await classService.updateClass(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Class updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const updateClassStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = classObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid class ID format.", 400));
        }

        const parsedBody = updateClassStatusSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await classService.updateClassStatus(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: parsedBody.data.isActive
                ? "Class activated successfully."
                : "Class deactivated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};
