import { Router } from "express";

import authRouter from "./auth.route";
import eventsRouter from "./events.route";
import bookingRouter from "./booking.route";

const router = Router();

router.use("/auth", authRouter);
router.use("/events", eventsRouter);
router.use("/bookings",bookingRouter);

export default router;
