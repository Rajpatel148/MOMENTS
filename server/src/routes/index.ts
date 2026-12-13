import { Router } from "express";

import authRouter from "./auth.route";
import eventsRouter from "./events.route";
import bookingRouter from "./booking.route";
import bookmarkRouter from "./bookmark.route";

const router = Router();

router.use("/auth", authRouter);
router.use("/events", eventsRouter);
router.use("/bookings", bookingRouter);
router.use("/bookmarks", bookmarkRouter);

export default router;
