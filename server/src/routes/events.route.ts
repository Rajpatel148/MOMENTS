import { Router, raw, type RequestHandler } from "express";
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
  deleteEventPhoto,
  getEventPhoto,
  uploadEventPhoto,
} from "../controllers/events/eventPhoto.controller";
import { createResponse } from "../utils/apiResponse";
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  requireUser,
} from "../middleware/auth.middleware";

const router = Router();
const parseEventPhoto = raw({ type: "image/*", limit: "4mb" });

const handlePhotoBody: RequestHandler = (req, res, next) => {
  parseEventPhoto(req, res, (error?: Error & { status?: number }) => {
    if (!error) {
      next();
      return;
    }

    const status = error.status === 413 ? 413 : 400;
    const message = status === 413
      ? "Image must be 4 MB or smaller"
      : "The image upload could not be read";
    res.status(status).json(createResponse(false, message, null));
  });
};

router.get("/search", optionalAuth, searchEvents);
router.get("/:id/photo", getEventPhoto);
router.get("/", optionalAuth, getUpcomingEvents);
router.post("/:id/book", requireAuth, requireUser, bookEvent);

router.use(requireAuth, requireAdmin);
router.post("/", createEvent);
router.put("/:id", updateEvent);
router.delete("/:id", deleteEvent);
router.post("/:id/add-seats", addSeats);
router.put("/:id/photo", handlePhotoBody, uploadEventPhoto);
router.delete("/:id/photo", deleteEventPhoto);

export default router;
