
import type { Request, Response } from "express";
import { z } from "zod";

import {
  getUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteAllNotifications,
} from "../services/notificationService.js";

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

function getSingleParam(
  param: string | string[] | undefined
): string | undefined {
  if (typeof param === "string") {
    return param;
  }

  if (Array.isArray(param)) {
    return param[0];
  }

  return undefined;
}

export const getNotifications = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const query = paginationSchema.safeParse(req.query);

    if (!query.success) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
      return;
    }

    const { page, limit } = query.data;

    const result = await getUserNotifications(
      req.session.userId as string,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications.",
    });
  }
};

export const getUnreadCount = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const count = await getUnreadNotificationCount(
      req.session.userId as string
    );

    res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    console.error("Unread notification count error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve unread notification count.",
    });
  }
};

export const markAsRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const notificationId = getSingleParam(
      req.params.notificationId
    );

    if (!notificationId) {
      res.status(400).json({
        success: false,
        message: "Valid notification ID is required.",
      });
      return;
    }

    const notification = await markNotificationAsRead(
      notificationId,
      req.session.userId as string
    );

    if (!notification) {
      res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notification.",
    });
  }
};

export const markAllAsRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await markAllNotificationsAsRead(
      req.session.userId as string
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notifications.",
    });
  }
};

// Delete one notification.
export const deleteOneNotification = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const notificationId = getSingleParam(
      req.params.notificationId
    );

    if (!notificationId) {
      res.status(400).json({
        success: false,
        message: "Valid notification ID is required.",
      });
      return;
    }

    const notification = await deleteNotification(
      notificationId,
      req.session.userId as string
    );

    if (!notification) {
      res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete notification.",
    });
  }
};

// Delete all notifications belonging to the logged-in user.
export const deleteAllUserNotifications = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await deleteAllNotifications(
      req.session.userId as string
    );

    res.status(200).json({
      success: true,
      message: "All notifications deleted successfully.",
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error("Delete all notifications error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete notifications.",
    });
  }
};
