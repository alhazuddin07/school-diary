import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as noticesController from "./notices.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
    "/form-options",
    requireRole("admin", "activityCoordinator"),
    noticesController.getFormOptions
);

router.get(
    "/",
    requireRole("admin", "activityCoordinator", "teacher", "student", "parent"),
    noticesController.listNotices
);

router.get(
    "/:id",
    requireRole("admin", "activityCoordinator", "teacher", "student", "parent"),
    noticesController.getNoticeById
);

router.post(
    "/",
    requireRole("admin", "activityCoordinator"),
    noticesController.createNotice
);

router.patch(
    "/:id",
    requireRole("admin", "activityCoordinator"),
    noticesController.updateNotice
);

router.patch(
    "/:id/publish",
    requireRole("admin", "activityCoordinator"),
    noticesController.publishNotice
);

router.patch(
    "/:id/archive",
    requireRole("admin", "activityCoordinator"),
    noticesController.archiveNotice
);

router.delete(
    "/:id",
    requireRole("admin", "activityCoordinator"),
    noticesController.deleteNotice
);

export default router;
