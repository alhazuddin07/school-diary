import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as assignmentController from "./teacher-assignments.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/form-options", assignmentController.getFormOptions);
router.post("/", assignmentController.createAssignment);
router.get("/", assignmentController.listAssignments);
router.get("/:id", assignmentController.getAssignmentById);
router.patch("/:id", assignmentController.updateAssignment);
router.delete("/:id", assignmentController.deleteAssignment);

export default router;
