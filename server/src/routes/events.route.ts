import { Router } from "express";
import { createEvent } from "../controllers/events.controller";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.post("/", requireAuth, requireAdmin, createEvent);

export default router;