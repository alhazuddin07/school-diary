import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as teacherController from "./teachers.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/my-classes", requireRole("teacher"), teacherController.getMyClasses);

router.use(requireRole("admin"));

router.get("/form-options", teacherController.getFormOptions);
router.post("/", teacherController.createTeacher);
router.get("/", teacherController.listTeachers);
router.get("/:id", teacherController.getTeacherById);
router.patch("/:id", teacherController.updateTeacher);
router.patch("/:id/status", teacherController.updateTeacherStatus);

export default router;
