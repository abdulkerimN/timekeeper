
import { Router } from "express";

import { requireAuth } from "../middleware/authMiddleware";

import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteOneNotification,
  deleteAllUserNotifications,
} from "../controllers/notificationController";

const router = Router();

router.use(requireAuth);

router.get("/", getNotifications);
router.get("/unread-count", getUnreadCount);

router.patch("/read-all", markAllAsRead);
router.patch("/:notificationId/read", markAsRead);

router.delete("/", deleteAllUserNotifications);
router.delete("/:notificationId", deleteOneNotification);

export default router;
