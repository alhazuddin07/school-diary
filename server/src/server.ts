
import "dotenv/config";
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import { applyDatabaseSchemas } from "./config/database-schemas.js";
import { createDatabaseIndexes } from "./config/database-indexes.js";
import { getAuth } from "./modules/auth/auth.js";
import apiRouter from "./routes/index.js";
import notFoundHandler from "./middlewares/not-found.js";
import globalErrorHandler from "./middlewares/global-error.js";

let initPromise: Promise<void> | null = null;

const ensureInitialized = async (): Promise<void> => {
    if (!initPromise) {
        initPromise = (async () => {
            await connectDatabase();
            await applyDatabaseSchemas();
            await createDatabaseIndexes();
        })().catch((error) => {
            initPromise = null;
            throw error;
        });
    }

    return initPromise;
};

const app = express();

if (env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// CORS configuration
app.use(
    cors({
        origin: env.trustedOrigins,
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

// Ensure database, schemas, and indexes are initialized before handling requests
app.use(async (_req, _res, next) => {
    try {
        await ensureInitialized();
        next();
    } catch (error) {
        next(error);
    }
});

// Better Auth handler - MUST be before express.json()
let authHandler: ReturnType<typeof toNodeHandler> | null = null;
app.all("/api/v1/auth/{*splat}", async (req, res, next) => {
    try {
        if (!authHandler) {
            authHandler = toNodeHandler(getAuth());
        }
        await authHandler(req, res);
    } catch (error) {
        next(error);
    }
});

// Parse JSON requests
app.use(express.json());

// Root route
app.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "School Diary API is running!",
    });
});

// API routes
app.use("/api", apiRouter);

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(globalErrorHandler);

// Start HTTP server only outside Vercel serverless environment
if (!process.env.VERCEL) {
    ensureInitialized()
        .then(() => {
            app.listen(env.PORT, () => {
                console.log(`Server running at http://localhost:${env.PORT}`);
                console.log(
                    `API available at http://localhost:${env.PORT}/api/v1`
                );
            });
        })
        .catch((error) => {
            console.error("Failed to start server:", error);
            process.exit(1);
        });
}

export default app;
