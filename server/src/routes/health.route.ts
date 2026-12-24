
import { Router } from "express";
import { getDatabase } from "../config/database.js";

const router = Router();

router.get("/health", async (_req, res) => {
    try {
        const db = getDatabase();

        await db.command({ ping: 1 });

        res.status(200).json({
            success: true,
            message: "School Diary API is healthy!",
            database: "connected",
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error("Health check failed:", error);

        res.status(503).json({
            success: false,
            message: "School Diary API is unhealthy!",
            database: "disconnected",
        });
    }
});

export default router;
