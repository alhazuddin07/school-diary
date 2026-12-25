import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as timetableController from "./timetable.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
    "/form-options",
    requireRole("admin", "teacher", "parent", "student"),
    timetableController.getFormOptions
);

router.get(
    "/",
    requireRole("admin", "teacher", "parent", "student"),
    timetableController.listTimetable
);

router.post(
    "/",
    requireRole("admin"),
    timetableController.createTimetableEntry
);

router.patch(
    "/:id",
    requireRole("admin"),
    timetableController.updateTimetableEntry
);

router.delete(
    "/:id",
    requireRole("admin"),
    timetableController.deleteTimetableEntry
);

export default router;
