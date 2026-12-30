import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as parentService from "./parents.service.js";
import {
    createParentSchema,
    listParentsQuerySchema,
    parentObjectIdSchema,
    updateParentSchema,
    updateParentStatusSchema,
} from "./parents.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const getFormOptions = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const data = await parentService.getParentFormOptions();

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createParent = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createParentSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const parent = await parentService.createParent(parsed.data);

        res.status(201).json({
            success: true,
            message: "Parent profile created successfully.",
            data: parent,
        });
    } catch (error) {
        next(error);
    }
};

export const listParents = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = listParentsQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await parentService.listParents(parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getParentById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = parentObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid parent ID format.", 400));
        }

        const parent = await parentService.getParentById(parsedId.data);

        res.status(200).json({
            success: true,
            data: parent,
        });
    } catch (error) {
        next(error);
    }
};

export const updateParent = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = parentObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid parent ID format.", 400));
        }

        const parsedBody = updateParentSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const parent = await parentService.updateParent(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Parent profile updated successfully.",
            data: parent,
        });
    } catch (error) {
        next(error);
    }
};

export const updateParentStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = parentObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid parent ID format.", 400));
        }

        const parsedBody = updateParentStatusSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const parent = await parentService.updateParentStatus(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: parsedBody.data.isActive
                ? "Parent profile activated successfully."
                : "Parent profile deactivated successfully.",
            data: parent,
        });
    } catch (error) {
        next(error);
    }
};

export const getMyChildren = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const data = await parentService.getMyChildren(req.user.id);

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};
