import { Router } from "express";

import authRouter from "./auth.route";
import eventsRouter from "./events.route";

const router = Router();

router.use("/auth", authRouter);
router.use("/events", eventsRouter);

export default router;
