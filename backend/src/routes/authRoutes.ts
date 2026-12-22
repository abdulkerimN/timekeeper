
import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  register,
  login,
  logout,
  getMe,
  getSocketToken,
} from "../controllers/authController";

import { requireAuth } from "../middleware/authMiddleware";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Please try again later.",
  },
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, getMe);

// Generate a short-lived token for Socket.IO authentication
router.get("/socket-token", requireAuth, getSocketToken);

export default router;
