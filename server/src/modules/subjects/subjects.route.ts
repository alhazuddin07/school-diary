import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as subjectController from "./subjects.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.post("/", subjectController.createSubject);
router.get("/", subjectController.listSubjects);
router.get("/:id", subjectController.getSubjectById);
router.patch("/:id", subjectController.updateSubject);
router.patch("/:id/status", subjectController.updateSubjectStatus);
router.patch("/:id/classes", subjectController.assignSubjectClasses);
router.delete("/:id", subjectController.deleteSubject);

export default router;
