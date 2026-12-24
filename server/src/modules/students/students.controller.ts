import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as studentService from "./students.service.js";
import {
    createStudentSchema,
    listStudentsQuerySchema,
    objectIdSchema,
    updateStudentSchema,
    updateStudentStatusSchema,
} from "./students.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const getFormOptions = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const data = await studentService.getStudentFormOptions();

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createStudent = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createStudentSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const student = await studentService.createStudent(parsed.data);

        res.status(201).json({
            success: true,
            message: "Student profile created successfully.",
            data: student,
        });
    } catch (error) {
        next(error);
    }
};

export const listStudents = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = listStudentsQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await studentService.listStudents(parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getStudentById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = objectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid student ID format.", 400));
        }

        const student = await studentService.getStudentById(parsedId.data);

        res.status(200).json({
            success: true,
            data: student,
        });
    } catch (error) {
        next(error);
    }
};

export const updateStudent = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = objectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid student ID format.", 400));
        }

        const parsedBody = updateStudentSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const student = await studentService.updateStudent(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Student profile updated successfully.",
            data: student,
        });
    } catch (error) {
        next(error);
    }
};

export const updateStudentStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = objectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid student ID format.", 400));
        }

        const parsedBody = updateStudentStatusSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const student = await studentService.updateStudentStatus(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: parsedBody.data.isActive
                ? "Student profile activated successfully."
                : "Student profile deactivated successfully.",
            data: student,
        });
    } catch (error) {
        next(error);
    }
};
