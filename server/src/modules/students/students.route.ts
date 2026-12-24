import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as studentController from "./students.controller.js";

const router = Router();

// All student management routes require authenticated admin access
router.use(requireAuth, requireRole("admin"));

router.get("/form-options", studentController.getFormOptions);
router.get("/", studentController.listStudents);
router.post("/", studentController.createStudent);
router.get("/:id", studentController.getStudentById);
router.patch("/:id", studentController.updateStudent);
router.patch("/:id/status", studentController.updateStudentStatus);

export default router;
