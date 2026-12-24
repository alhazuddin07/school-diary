
import type { Request, Response, NextFunction } from "express";
import AppError from "../utils/app-error.js";

const globalErrorHandler = (
    error: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
) => {
    let statusCode = 500;
    let message = "Internal Server Error";

    if (error instanceof AppError) {
        statusCode = error.statusCode;
        message = error.message;
    } else if (error.message) {
        message = error.message;
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === "development" && {
            stack: error.stack,
        }),
    });
};

export default globalErrorHandler;
