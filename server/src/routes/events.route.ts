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
  optionalAuth,
  requireAdmin,
  requireAuth,
  requireUser,
} from "../middleware/auth.middleware";

const router = Router();

router.get("/search", optionalAuth, searchEvents);
router.get("/", optionalAuth, getUpcomingEvents);
router.post("/:id/book", requireAuth, requireUser, bookEvent);

router.use(requireAuth, requireAdmin);
router.post("/", createEvent);
router.put("/:id", updateEvent);
router.delete("/:id", deleteEvent);
router.post("/:id/add-seats", addSeats);

export default router;