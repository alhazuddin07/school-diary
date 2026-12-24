
import { Router } from "express";
import { toNodeHandler } from "better-auth/node";

import { getAuth } from "./auth.js";

const router = Router();

router.all("/{*splat}", (req, res) => {
    const authHandler = toNodeHandler(getAuth());

    return authHandler(req, res);
});

export default router;
