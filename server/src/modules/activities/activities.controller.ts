import type { NextFunction, Request, Response } from "express";
import type { ZodError } from "zod";

import AppError from "../../utils/app-error.js";
import * as activitiesService from "./activities.service.js";
import {
    activityObjectIdSchema,
    createActivitySchema,
    listActivitiesQuerySchema,
    listParticipantsQuerySchema,
    markParticipantAttendanceSchema,
    participantObjectIdSchema,
    updateActivitySchema,
} from "./activities.validation.js";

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

        const data = await activitiesService.getActivityFormOptions();

        res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        next(error);
    }
};

export const createActivity = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = createActivitySchema.safeParse(req.body);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const activity = await activitiesService.createActivity(
            req.user,
            parsed.data
        );

        res.status(201).json({
            success: true,
            message: "Activity created successfully.",
            data: activity,
        });
    } catch (error) {
        next(error);
    }
};

export const listActivities = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsed = listActivitiesQuerySchema.safeParse(req.query);
        if (!parsed.success) {
            return next(new AppError(formatZodError(parsed.error), 400));
        }

        const result = await activitiesService.listActivities(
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

export const getActivityById = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        const activity = await activitiesService.getActivityByIdForUser(
            req.user,
            parsedId.data
        );

        res.status(200).json({
            success: true,
            data: activity,
        });
    } catch (error) {
        next(error);
    }
};

export const updateActivity = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        const parsedBody = updateActivitySchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const activity = await activitiesService.updateActivity(
            req.user,
            parsedId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Activity updated successfully.",
            data: activity,
        });
    } catch (error) {
        next(error);
    }
};

export const publishActivity = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        const activity = await activitiesService.publishActivity(
            req.user,
            parsedId.data
        );

        res.status(200).json({
            success: true,
            message: "Activity published successfully.",
            data: activity,
        });
    } catch (error) {
        next(error);
    }
};

export const cancelActivity = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        const activity = await activitiesService.cancelActivity(
            req.user,
            parsedId.data
        );

        res.status(200).json({
            success: true,
            message: "Activity cancelled successfully.",
            data: activity,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteActivity = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        await activitiesService.deleteActivity(req.user, parsedId.data);

        res.status(200).json({
            success: true,
            message: "Activity deleted successfully.",
        });
    } catch (error) {
        next(error);
    }
};

export const registerForActivity = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        const registration = await activitiesService.registerForActivity(
            req.user,
            parsedId.data
        );

        res.status(201).json({
            success: true,
            message: "Registered for activity successfully.",
            data: registration,
        });
    } catch (error) {
        next(error);
    }
};

export const cancelRegistration = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        const registration = await activitiesService.cancelRegistration(
            req.user,
            parsedId.data
        );

        res.status(200).json({
            success: true,
            message: "Registration cancelled successfully.",
            data: registration,
        });
    } catch (error) {
        next(error);
    }
};

export const listActivityParticipants = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        const parsedQuery = listParticipantsQuerySchema.safeParse(req.query);
        if (!parsedQuery.success) {
            return next(new AppError(formatZodError(parsedQuery.error), 400));
        }

        const result = await activitiesService.listActivityParticipants(
            req.user,
            parsedId.data,
            parsedQuery.data
        );

        res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const markParticipantAttendance = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const parsedActivityId = activityObjectIdSchema.safeParse(req.params.id);
        if (!parsedActivityId.success) {
            return next(new AppError("Invalid activity ID format.", 400));
        }

        const parsedParticipantId = participantObjectIdSchema.safeParse(
            req.params.participantId
        );
        if (!parsedParticipantId.success) {
            return next(new AppError("Invalid participant ID format.", 400));
        }

        const parsedBody = markParticipantAttendanceSchema.safeParse(req.body);
        if (!parsedBody.success) {
            return next(new AppError(formatZodError(parsedBody.error), 400));
        }

        const updated = await activitiesService.markParticipantAttendance(
            req.user,
            parsedActivityId.data,
            parsedParticipantId.data,
            parsedBody.data
        );

        res.status(200).json({
            success: true,
            message: "Participant attendance updated successfully.",
            data: updated,
        });
    } catch (error) {
        next(error);
    }
};
