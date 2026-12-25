
import dotenv from "dotenv";

dotenv.config();

const startServer = async () => {
    try {
        // Validate environment variables
        const { env } = await import("./config/env.js");

        // Database imports
        const { connectDatabase } = await import("./config/database.js");
        const { createDatabaseIndexes } = await import("./config/database-indexes.js");
        const { applyDatabaseSchemas } = await import("./config/database-schemas.js");

        // Connect database first
        await connectDatabase();

        // Apply database schemas
        await applyDatabaseSchemas();

        // Create database indexes
        await createDatabaseIndexes();

        // Express imports
        const express = (await import("express")).default;
        const cors = (await import("cors")).default;

        // Better Auth imports
        const { toNodeHandler } = await import("better-auth/node");
        const { getAuth } = await import("./modules/auth/auth.js");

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

        // Better Auth handler - MUST be before express.json()
        app.all(
            "/api/v1/auth/{*splat}",
            toNodeHandler(getAuth())
        );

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
        const { default: apiRouter } = await import("./routes/index.js");
        app.use("/api", apiRouter);

        // 404 handler
        const { default: notFoundHandler } = await import("./middlewares/not-found.js");
        app.use(notFoundHandler);

        // Global error handler
        const { default: globalErrorHandler } = await import("./middlewares/global-error.js");
        app.use(globalErrorHandler);

        // Start server
        app.listen(env.PORT, () => {
            console.log(`Server running at http://localhost:${env.PORT}`);
            console.log(`API available at http://localhost:${env.PORT}/api/v1`);
        });

    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
};

startServer();
