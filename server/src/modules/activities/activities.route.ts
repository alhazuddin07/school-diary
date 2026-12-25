import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as activitiesController from "./activities.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
    "/form-options",
    requireRole("admin", "activityCoordinator"),
    activitiesController.getFormOptions
);

router.get(
    "/",
    requireRole("admin", "activityCoordinator", "teacher", "student", "parent"),
    activitiesController.listActivities
);

router.get(
    "/:id",
    requireRole("admin", "activityCoordinator", "teacher", "student", "parent"),
    activitiesController.getActivityById
);

router.post(
    "/",
    requireRole("admin", "activityCoordinator"),
    activitiesController.createActivity
);

router.patch(
    "/:id",
    requireRole("admin", "activityCoordinator"),
    activitiesController.updateActivity
);

router.patch(
    "/:id/publish",
    requireRole("admin", "activityCoordinator"),
    activitiesController.publishActivity
);

router.patch(
    "/:id/cancel",
    requireRole("admin", "activityCoordinator"),
    activitiesController.cancelActivity
);

router.delete(
    "/:id",
    requireRole("admin", "activityCoordinator"),
    activitiesController.deleteActivity
);

router.post(
    "/:id/register",
    requireRole("student"),
    activitiesController.registerForActivity
);

router.patch(
    "/:id/cancel-registration",
    requireRole("student"),
    activitiesController.cancelRegistration
);

router.get(
    "/:id/participants",
    requireRole("admin", "activityCoordinator"),
    activitiesController.listActivityParticipants
);

router.patch(
    "/:id/participants/:participantId/attendance",
    requireRole("admin", "activityCoordinator"),
    activitiesController.markParticipantAttendance
);

export default router;
