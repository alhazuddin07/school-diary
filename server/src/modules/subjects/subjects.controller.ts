import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as subjectService from "./subjects.service.js";
import {
    assignSubjectClassesSchema,
    createSubjectSchema,
    listSubjectsQuerySchema,
    subjectObjectIdSchema,
    updateSubjectSchema,
    updateSubjectStatusSchema,
} from "./subjects.validation.js";

const formatZodError = (error: ZodError): string => {
    return error.issues.map((issue) => issue.message).join(" ");
};

export const createSubject = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = createSubjectSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const created = await subjectService.createSubject(parsed.data);

        res.status(201).json({
            success: true,
            message: "Subject created successfully.",
            data: created,
        });
    } catch (error) {
        next(error);
    }
};

export const listSubjects = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsed = listSubjectsQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await subjectService.listSubjects(parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getSubjectById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = subjectObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid subject ID format.", 400));
        }

        const item = await subjectService.getSubjectById(parsedId.data);

        res.status(200).json({
            success: true,
            data: item,
        });
    } catch (error) {
        next(error);
    }
};

export const updateSubject = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = subjectObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid subject ID format.", 400));
        }

        const parsedBody = updateSubjectSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await subjectService.updateSubject(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Subject updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const updateSubjectStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = subjectObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid subject ID format.", 400));
        }

        const parsedBody = updateSubjectStatusSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await subjectService.updateSubjectStatus(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: parsedBody.data.isActive
                ? "Subject activated successfully."
                : "Subject deactivated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const assignSubjectClasses = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = subjectObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid subject ID format.", 400));
        }

        const parsedBody = assignSubjectClassesSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await subjectService.assignSubjectClasses(
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Subject classes updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteSubject = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const parsedId = subjectObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid subject ID format.", 400));
        }

        const deleted = await subjectService.deleteSubject(parsedId.data);

        res.status(200).json({
            success: true,
            message: "Subject deleted successfully.",
            data: deleted,
        });
    } catch (error) {
        next(error);
    }
};
