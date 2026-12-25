import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as examsController from "./exams.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
    "/form-options",
    requireRole("admin", "teacher", "parent", "student"),
    examsController.getFormOptions
);

router.get(
    "/results/my",
    requireRole("student"),
    examsController.getMyPublishedResults
);

router.get(
    "/results/children",
    requireRole("parent"),
    examsController.getChildrenPublishedResults
);

router.get(
    "/",
    requireRole("admin", "teacher", "parent", "student"),
    examsController.listExams
);

router.post(
    "/",
    requireRole("admin"),
    examsController.createExam
);

router.patch(
    "/:id",
    requireRole("admin"),
    examsController.updateExam
);

router.patch(
    "/:id/publish",
    requireRole("admin"),
    examsController.publishExam
);

router.delete(
    "/:id",
    requireRole("admin"),
    examsController.deleteExam
);

router.get(
    "/:id/marks-sheet",
    requireRole("admin", "teacher"),
    examsController.getExamMarksSheet
);

router.post(
    "/:id/results",
    requireRole("admin", "teacher"),
    examsController.createExamResult
);

router.patch(
    "/:id/results",
    requireRole("admin", "teacher"),
    examsController.updateExamResult
);

export default router;
