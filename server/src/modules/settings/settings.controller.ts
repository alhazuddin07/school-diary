import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as settingsService from "./settings.service.js";
import { updateSettingsSchema } from "./settings.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const getSettings = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const data = await settingsService.getSchoolSettings();
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

export const updateSettings = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = updateSettingsSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const updated = await settingsService.updateSchoolSettings(
            req.user.id,
            parsed.data
        );

        res.status(200).json({
            success: true,
            message: "School settings updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};
