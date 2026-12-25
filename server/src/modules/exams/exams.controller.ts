import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as examsService from "./exams.service.js";
import {
    createExamSchema,
    examObjectIdSchema,
    listExamsQuerySchema,
    saveResultSchema,
    updateExamSchema,
} from "./exams.validation.js";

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

        const data = await examsService.getExamFormOptions(req.user);
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

export const createExam = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createExamSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const exam = await examsService.createExam(req.user, parsed.data);
        res.status(201).json({
            success: true,
            message: "Exam created successfully.",
            data: exam,
        });
    } catch (error) {
        next(error);
    }
};

export const listExams = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listExamsQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await examsService.listExams(req.user, parsed.data);
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

export const updateExam = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = examObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid exam ID format.", 400));
        }

        const parsedBody = updateExamSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const exam = await examsService.updateExam(
            parsedId.data,
            parsedBody.data
        );
        res.status(200).json({
            success: true,
            message: "Exam updated successfully.",
            data: exam,
        });
    } catch (error) {
        next(error);
    }
};

export const publishExam = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = examObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid exam ID format.", 400));
        }

        const exam = await examsService.publishExam(parsedId.data);
        res.status(200).json({
            success: true,
            message: "Exam results published successfully.",
            data: exam,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteExam = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = examObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid exam ID format.", 400));
        }

        await examsService.deleteExam(parsedId.data);
        res.status(200).json({
            success: true,
            message: "Exam deleted successfully.",
        });
    } catch (error) {
        next(error);
    }
};

export const getExamMarksSheet = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = examObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid exam ID format.", 400));
        }

        const sheet = await examsService.getExamMarksSheet(
            req.user,
            parsedId.data
        );
        res.status(200).json({ success: true, data: sheet });
    } catch (error) {
        next(error);
    }
};

export const createExamResult = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = examObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid exam ID format.", 400));
        }

        const parsedBody = saveResultSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const result = await examsService.createExamResult(
            req.user,
            parsedId.data,
            parsedBody.data
        );
        res.status(201).json({
            success: true,
            message: "Result recorded successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const updateExamResult = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = examObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid exam ID format.", 400));
        }

        const parsedBody = saveResultSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const result = await examsService.updateExamResult(
            req.user,
            parsedId.data,
            parsedBody.data
        );
        res.status(200).json({
            success: true,
            message: "Result updated successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getMyPublishedResults = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const results = await examsService.getStudentPublishedResults(req.user.id);
        res.status(200).json({ success: true, data: results });
    } catch (error) {
        next(error);
    }
};

export const getChildrenPublishedResults = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const studentId =
            typeof req.query.studentId === "string" && req.query.studentId.trim()
                ? req.query.studentId.trim()
                : undefined;

        const results = await examsService.getParentChildrenPublishedResults(
            req.user.id,
            studentId
        );
        res.status(200).json({ success: true, data: results });
    } catch (error) {
        next(error);
    }
};
