import { Router } from "express";
import {
  createEvent,
  getUpcomingEvents,
  searchEvents,
} from "../controllers/events/events.controller";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/search", requireAuth, searchEvents);
router.get("/", requireAuth, getUpcomingEvents);
router.post("/", requireAuth, requireAdmin, createEvent);

export default router;