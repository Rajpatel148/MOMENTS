import { Router } from "express";
import {
  login,
  logout,
  register,
  updateAccount,
} from "../controllers/auth/auth.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", requireAuth, logout);
router.patch("/me", requireAuth, updateAccount);

export default router;
