import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { getAuth } from "../modules/auth/auth.js";
import AppError from "../utils/app-error.js";
import { USER_ROLES, type UserRole } from "../types/auth.types.js";

const isValidRole = (value: unknown): value is UserRole => {
    return (
        typeof value === "string" &&
        (USER_ROLES as readonly string[]).includes(value)
    );
};

/**
 * Verifies the Better Auth session from request headers and attaches
 * the authenticated user to `req.user`.
 */
export const requireAuth = async (
    req: Request,
    _res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const session = await getAuth().api.getSession({
            headers: fromNodeHeaders(req.headers),
        });

        if (!session || !session.user) {
            return next(new AppError("Authentication required.", 401));
        }

        const rawUser = session.user as {
            id: string;
            name: string;
            email: string;
            role?: unknown;
            isActive?: unknown;
        };

        if (rawUser.isActive !== true) {
            return next(
                new AppError("Your account is deactivated or inactive.", 403)
            );
        }

        if (!isValidRole(rawUser.role)) {
            return next(new AppError("User role is invalid or missing.", 403));
        }

        req.user = {
            id: rawUser.id,
            name: rawUser.name,
            email: rawUser.email,
            role: rawUser.role,
            isActive: true,
        };

        next();
    } catch (error) {
        next(error);
    }
};

/**
 * Restricts route access to users whose verified session role is in `allowedRoles`.
 */
export const requireRole = (...allowedRoles: UserRole[]) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.user) {
            return next(new AppError("Authentication required.", 401));
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(
                new AppError("You do not have permission to access this resource.", 403)
            );
        }

        next();
    };
};
