import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../types/auth.types.js";
import { getDashboard } from "./dashboard.controller.js";

const router = Router();

router.get("/", requireAuth, requireRole(...USER_ROLES), getDashboard);

export default router;
