import { Router } from "express";
import {
  createEvent,
  getUpcomingEvents,
} from "../controllers/events/events.controller";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/", requireAuth, getUpcomingEvents);
router.post("/", requireAuth, requireAdmin, createEvent);

export default router;