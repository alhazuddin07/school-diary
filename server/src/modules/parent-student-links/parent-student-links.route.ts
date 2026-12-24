import { Router } from "express";

import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import * as linkController from "./parent-student-links.controller.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/form-options", linkController.getFormOptions);
router.post("/", linkController.createLink);
router.get("/", linkController.listLinks);
router.get("/:id", linkController.getLinkById);
router.patch("/:id", linkController.updateLink);
router.delete("/:id", linkController.deleteLink);

export default router;
