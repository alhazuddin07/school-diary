
import { Router } from "express";

import dashboardRouter from "../modules/dashboard/dashboard.route.js";
import studentsRouter from "../modules/students/students.route.js";
import healthRouter from "./health.route.js";

const router = Router();

// API version 1
const v1Router = Router();

// Health check
v1Router.use(healthRouter);

// Role-based dashboard
v1Router.use("/dashboard", dashboardRouter);

// Student management (admin)
v1Router.use("/students", studentsRouter);

// Mount versioned routes
router.use("/v1", v1Router);

export default router;
