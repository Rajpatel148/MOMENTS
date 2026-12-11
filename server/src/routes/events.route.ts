import { Router } from "express";
import { createEvent } from "../controllers/events.controller";
import { requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.post("/", requireAdmin, createEvent);

export default router;