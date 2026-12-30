import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as leaveService from "./leaves.service.js";
import {
    createLeaveApplicationSchema,
    leaveObjectIdSchema,
    listLeaveApplicationsQuerySchema,
    reviewLeaveApplicationSchema,
} from "./leaves.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const createLeaveApplication = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createLeaveApplicationSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const application = await leaveService.createLeaveApplication(
            req.user,
            parsed.data
        );

        res.status(201).json({
            success: true,
            message: "Leave application submitted successfully.",
            data: application,
        });
    } catch (error) {
        next(error);
    }
};

export const listLeaveApplications = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listLeaveApplicationsQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await leaveService.listLeaveApplications(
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

export const reviewLeaveApplication = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = leaveObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(
                new AppError("Invalid leave application ID format.", 400)
            );
        }

        const parsedBody = reviewLeaveApplicationSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await leaveService.reviewLeaveApplication(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: `Leave application ${parsedBody.data.status}.`,
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};
