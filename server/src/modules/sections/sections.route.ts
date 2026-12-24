import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as sectionController from "./sections.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.post("/", sectionController.createSection);
router.get("/", sectionController.listSections);
router.get("/:id", sectionController.getSectionById);
router.patch("/:id", sectionController.updateSection);
router.patch("/:id/status", sectionController.updateSectionStatus);

export default router;
