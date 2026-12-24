import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as attendanceController from "./attendance.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
    "/form-options",
    requireRole("admin", "teacher", "parent", "student"),
    attendanceController.getFormOptions
);

router.get(
    "/sheet",
    requireRole("admin", "teacher"),
    attendanceController.getAttendanceSheet
);

router.get(
    "/report",
    requireRole("admin", "teacher", "parent", "student"),
    attendanceController.getAttendanceReport
);

router.get(
    "/",
    requireRole("admin", "teacher", "parent", "student"),
    attendanceController.listAttendance
);

router.post(
    "/",
    requireRole("admin", "teacher"),
    attendanceController.createAttendance
);

router.patch(
    "/:id",
    requireRole("admin", "teacher"),
    attendanceController.updateAttendance
);

export default router;
