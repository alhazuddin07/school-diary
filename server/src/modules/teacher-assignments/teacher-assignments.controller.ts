import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as assignmentService from "./teacher-assignments.service.js";
import {
    assignmentObjectIdSchema,
    createTeacherAssignmentSchema,
    listTeacherAssignmentsQuerySchema,
    updateTeacherAssignmentSchema,
} from "./teacher-assignments.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const getFormOptions = async (
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const data = await assignmentService.getAssignmentFormOptions();

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createAssignment = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createTeacherAssignmentSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const created = await assignmentService.createAssignment(parsed.data);

        res.status(201).json({
            success: true,
            message: "Teacher assignment created successfully.",
            data: created,
        });
    } catch (error) {
        next(error);
    }
};

export const listAssignments = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = listTeacherAssignmentsQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await assignmentService.listAssignments(parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getAssignmentById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = assignmentObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid assignment ID format.", 400));
        }

        const item = await assignmentService.getAssignmentById(parsedId.data);

        res.status(200).json({
            success: true,
            data: item,
        });
    } catch (error) {
        next(error);
    }
};

export const updateAssignment = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = assignmentObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid assignment ID format.", 400));
        }

        const parsedBody = updateTeacherAssignmentSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await assignmentService.updateAssignment(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Teacher assignment updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteAssignment = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = assignmentObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid assignment ID format.", 400));
        }

        await assignmentService.deleteAssignment(parsedId.data);

        res.status(200).json({
            success: true,
            message: "Teacher assignment removed successfully.",
        });
    } catch (error) {
        next(error);
    }
};
