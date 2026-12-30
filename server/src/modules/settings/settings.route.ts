import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as settingsController from "./settings.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", settingsController.getSettings);
router.patch("/", settingsController.updateSettings);

export default router;
