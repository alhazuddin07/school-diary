
import type { Request, Response, NextFunction } from "express";
import AppError from "../utils/app-error.js";

const notFoundHandler = (
    req: Request,
    _res: Response,
    next: NextFunction
) => {
    const error = new AppError(
        `Route not found: ${req.method} ${req.originalUrl}`,
        404
    );

    next(error);
};

export default notFoundHandler;
