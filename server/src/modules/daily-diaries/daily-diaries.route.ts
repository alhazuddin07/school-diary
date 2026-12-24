import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as diaryController from "./daily-diaries.controller.js";

const router = Router();

router.use(requireAuth);

router.get(
    "/form-options",
    requireRole("admin", "teacher", "parent", "student"),
    diaryController.getFormOptions
);

router.get(
    "/",
    requireRole("admin", "teacher", "parent", "student"),
    diaryController.listDailyDiaries
);

router.post(
    "/",
    requireRole("admin", "teacher"),
    diaryController.createDailyDiary
);

router.patch(
    "/:id",
    requireRole("admin", "teacher"),
    diaryController.updateDailyDiary
);

router.delete(
    "/:id",
    requireRole("admin", "teacher"),
    diaryController.deleteDailyDiary
);

export default router;
