import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as reportController from "./reports.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/form-options", reportController.getFormOptions);
router.get("/attendance", reportController.getAttendanceReport);
router.get("/academic", reportController.getAcademicReport);
router.get("/students", reportController.getStudentOverviewReport);

export default router;
