import type { NextFunction, Request, Response } from "express";

import AppError from "../../utils/app-error.js";
import { getDashboardDataForUser } from "./dashboard.service.js";

export const getDashboard = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const studentIdParam =
            typeof req.query.studentId === "string" &&
            req.query.studentId.trim().length > 0
                ? req.query.studentId.trim()
                : undefined;

        const data = await getDashboardDataForUser(req.user, studentIdParam);

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};
