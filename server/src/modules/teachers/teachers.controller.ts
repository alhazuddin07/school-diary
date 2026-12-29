import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as teacherService from "./teachers.service.js";
import {
    createTeacherSchema,
    listTeachersQuerySchema,
    teacherObjectIdSchema,
    updateTeacherSchema,
    updateTeacherStatusSchema,
} from "./teachers.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const getFormOptions = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const data = await teacherService.getTeacherFormOptions();

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createTeacher = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createTeacherSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const teacher = await teacherService.createTeacher(parsed.data);

        res.status(201).json({
            success: true,
            message: "Teacher profile created successfully.",
            data: teacher,
        });
    } catch (error) {
        next(error);
    }
};

export const listTeachers = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = listTeachersQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await teacherService.listTeachers(parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getTeacherById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = teacherObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid teacher ID format.", 400));
        }

        const teacher = await teacherService.getTeacherById(parsedId.data);

        res.status(200).json({
            success: true,
            data: teacher,
        });
    } catch (error) {
        next(error);
    }
};

export const updateTeacher = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = teacherObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid teacher ID format.", 400));
        }

        const parsedBody = updateTeacherSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const teacher = await teacherService.updateTeacher(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Teacher profile updated successfully.",
            data: teacher,
        });
    } catch (error) {
        next(error);
    }
};

export const updateTeacherStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = teacherObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid teacher ID format.", 400));
        }

        const parsedBody = updateTeacherStatusSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const teacher = await teacherService.updateTeacherStatus(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: parsedBody.data.isActive
                ? "Teacher profile activated successfully."
                : "Teacher profile deactivated successfully.",
            data: teacher,
        });
    } catch (error) {
        next(error);
    }
};

export const getMyClasses = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const data = await teacherService.getMyClasses(req.user.id);

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};
