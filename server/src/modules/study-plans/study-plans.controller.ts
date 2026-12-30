import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as studyPlanService from "./study-plans.service.js";
import {
    createStudyPlanSchema,
    listStudyPlansQuerySchema,
    studyPlanObjectIdSchema,
    updateStudyPlanSchema,
    updateStudyPlanStatusSchema,
} from "./study-plans.validation.js";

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

        const data = await studyPlanService.getStudyPlanFormOptions(req.user.id);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

export const listStudyPlans = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listStudyPlansQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await studyPlanService.listStudyPlans(
            req.user.id,
            parsed.data
        );
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

export const createStudyPlan = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createStudyPlanSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const created = await studyPlanService.createStudyPlan(
            req.user.id,
            parsed.data
        );
        res.status(201).json({
            success: true,
            message: "Study plan created successfully.",
            data: created,
        });
    } catch (error) {
        next(error);
    }
};

export const updateStudyPlan = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = studyPlanObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid study plan ID format.", 400));
        }

        const parsedBody = updateStudyPlanSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await studyPlanService.updateStudyPlan(
            req.user.id,
            parsedId.data,
            parsedBody.data
        );
        res.status(200).json({
            success: true,
            message: "Study plan updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const updateStudyPlanStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = studyPlanObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid study plan ID format.", 400));
        }

        const parsedBody = updateStudyPlanStatusSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await studyPlanService.updateStudyPlanStatus(
            req.user.id,
            parsedId.data,
            parsedBody.data
        );
        res.status(200).json({
            success: true,
            message: `Study plan marked as ${parsedBody.data.status}.`,
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteStudyPlan = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = studyPlanObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid study plan ID format.", 400));
        }

        const deleted = await studyPlanService.deleteStudyPlan(
            req.user.id,
            parsedId.data
        );
        res.status(200).json({
            success: true,
            message: "Study plan deleted successfully.",
            data: deleted,
        });
    } catch (error) {
        next(error);
    }
};
