import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
} from "../controllers/events/events.controller";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware";

const router = Router();

// Protected routes for authenticated users
router.use(requireAuth);
router.get("/search", searchEvents);
router.get("/", getUpcomingEvents);

// Admin Only routes
router.use(requireAdmin);
router.post("/", createEvent);
router.put("/:id", updateEvent);
router.delete("/:id", deleteEvent);

export default router;