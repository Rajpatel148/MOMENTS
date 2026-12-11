import { Router } from "express";
import {
  addSeats,
  bookEvent,
  createEvent,
  deleteEvent,
  getUpcomingEvents,
  searchEvents,
  updateEvent,
} from "../controllers/events/events.controller";
import {
  requireAdmin,
  requireAuth,
  requireUser,
} from "../middleware/auth.middleware";

const router = Router();

// Protected routes for authenticated users
router.use(requireAuth);
router.get("/search", searchEvents);
router.get("/", getUpcomingEvents);
router.post("/:id/book", requireUser, bookEvent);

// Admin Only routes
router.use(requireAdmin);
router.post("/", createEvent);
router.put("/:id", updateEvent);
router.delete("/:id", deleteEvent);
router.post("/:id/add-seats", addSeats);

export default router;