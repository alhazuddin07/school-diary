import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as leaveController from "./leaves.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
    "/",
    requireRole("admin", "teacher", "student", "parent"),
    leaveController.listLeaveApplications
);

router.post(
    "/",
    requireRole("parent", "student"),
    leaveController.createLeaveApplication
);

router.patch(
    "/:id/review",
    requireRole("admin", "teacher"),
    leaveController.reviewLeaveApplication
);

export default router;
