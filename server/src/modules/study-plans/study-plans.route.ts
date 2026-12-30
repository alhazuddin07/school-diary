import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as studyPlanController from "./study-plans.controller.js";

const router = Router();

router.use(requireAuth, requireRole("student"));

router.get("/form-options", studyPlanController.getFormOptions);
router.get("/", studyPlanController.listStudyPlans);
router.post("/", studyPlanController.createStudyPlan);
router.patch("/:id", studyPlanController.updateStudyPlan);
router.patch("/:id/status", studyPlanController.updateStudyPlanStatus);
router.delete("/:id", studyPlanController.deleteStudyPlan);

export default router;
