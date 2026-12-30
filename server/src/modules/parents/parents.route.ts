import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as parentController from "./parents.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/my-children", requireRole("parent"), parentController.getMyChildren);

router.use(requireRole("admin"));

router.get("/form-options", parentController.getFormOptions);
router.post("/", parentController.createParent);
router.get("/", parentController.listParents);
router.get("/:id", parentController.getParentById);
router.patch("/:id", parentController.updateParent);
router.patch("/:id/status", parentController.updateParentStatus);

export default router;
