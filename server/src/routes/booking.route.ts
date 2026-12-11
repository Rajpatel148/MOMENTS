import { Router } from "express";
import * as bookingController from "../controllers/booking/booking.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuth);
router.get("/me", bookingController.getMyBookings);     
router.post("/:id/cancel", bookingController.cancelBooking);

export default router;
