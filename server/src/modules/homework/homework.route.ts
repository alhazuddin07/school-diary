import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as homeworkController from "./homework.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
    "/form-options",
    requireRole("admin", "teacher", "parent", "student"),
    homeworkController.getFormOptions
);

router.get(
    "/",
    requireRole("admin", "teacher", "parent", "student"),
    homeworkController.listHomework
);

router.get(
    "/:id",
    requireRole("admin", "teacher", "parent", "student"),
    homeworkController.getHomeworkById
);

router.post(
    "/",
    requireRole("admin", "teacher"),
    homeworkController.createHomework
);

router.patch(
    "/:id",
    requireRole("admin", "teacher"),
    homeworkController.updateHomework
);

router.delete(
    "/:id",
    requireRole("admin", "teacher"),
    homeworkController.deleteHomework
);

router.post(
    "/:id/submit",
    requireRole("student"),
    homeworkController.submitHomework
);

router.patch(
    "/:id/submit",
    requireRole("student"),
    homeworkController.updateSubmission
);

router.get(
    "/:id/submissions",
    requireRole("admin", "teacher"),
    homeworkController.getHomeworkSubmissions
);

router.patch(
    "/submissions/:submissionId/evaluate",
    requireRole("admin", "teacher"),
    homeworkController.evaluateSubmission
);

router.patch(
    "/submissions/:submissionId/return",
    requireRole("admin", "teacher"),
    homeworkController.returnSubmission
);

export default router;
