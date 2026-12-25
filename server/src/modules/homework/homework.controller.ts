import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as homeworkService from "./homework.service.js";
import {
    createHomeworkSchema,
    evaluateSubmissionSchema,
    homeworkObjectIdSchema,
    listHomeworkQuerySchema,
    returnSubmissionSchema,
    submissionObjectIdSchema,
    submitHomeworkSchema,
    updateHomeworkSchema,
} from "./homework.validation.js";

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

        const data = await homeworkService.getHomeworkFormOptions(req.user);

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createHomework = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createHomeworkSchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const hw = await homeworkService.createHomework(req.user, parsed.data);

        res.status(201).json({
            success: true,
            message: "Homework created successfully.",
            data: hw,
        });
    } catch (error) {
        next(error);
    }
};

export const listHomework = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listHomeworkQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await homeworkService.listHomework(req.user, parsed.data);

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getHomeworkById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = homeworkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid homework ID format.", 400));
        }

        const hw = await homeworkService.getHomeworkById(
            req.user,
            parsedId.data
        );

        res.status(200).json({
            success: true,
            data: hw,
        });
    } catch (error) {
        next(error);
    }
};

export const updateHomework = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = homeworkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid homework ID format.", 400));
        }

        const parsedBody = updateHomeworkSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const hw = await homeworkService.updateHomework(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Homework updated successfully.",
            data: hw,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteHomework = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = homeworkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid homework ID format.", 400));
        }

        await homeworkService.deleteHomework(req.user, parsedId.data);

        res.status(200).json({
            success: true,
            message: "Homework deleted successfully.",
        });
    } catch (error) {
        next(error);
    }
};

export const submitHomework = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = homeworkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid homework ID format.", 400));
        }

        const parsedBody = submitHomeworkSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const submission = await homeworkService.submitHomework(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(201).json({
            success: true,
            message: "Homework submitted successfully.",
            data: submission,
        });
    } catch (error) {
        next(error);
    }
};

export const updateSubmission = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = homeworkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid homework ID format.", 400));
        }

        const parsedBody = submitHomeworkSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const submission = await homeworkService.updateSubmission(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Submission updated successfully.",
            data: submission,
        });
    } catch (error) {
        next(error);
    }
};

export const getHomeworkSubmissions = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = homeworkObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid homework ID format.", 400));
        }

        const submissions = await homeworkService.getHomeworkSubmissions(
            req.user,
            parsedId.data
        );

        res.status(200).json({
            success: true,
            data: submissions,
        });
    } catch (error) {
        next(error);
    }
};

export const evaluateSubmission = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = submissionObjectIdSchema.safeParse(
            req.params.submissionId
        );
        if (!parsedId.success) {
            return next(new AppError("Invalid submission ID format.", 400));
        }

        const parsedBody = evaluateSubmissionSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const submission = await homeworkService.evaluateSubmission(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Submission evaluated successfully.",
            data: submission,
        });
    } catch (error) {
        next(error);
    }
};

export const returnSubmission = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = submissionObjectIdSchema.safeParse(
            req.params.submissionId
        );
        if (!parsedId.success) {
            return next(new AppError("Invalid submission ID format.", 400));
        }

        const parsedBody = returnSubmissionSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const submission = await homeworkService.returnSubmission(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Submission returned for revision.",
            data: submission,
        });
    } catch (error) {
        next(error);
    }
};
