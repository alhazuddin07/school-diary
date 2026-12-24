import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as classController from "./classes.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.post("/", classController.createClass);
router.get("/", classController.listClasses);
router.get("/:id", classController.getClassById);
router.patch("/:id", classController.updateClass);
router.patch("/:id/status", classController.updateClassStatus);

export default router;
