
import api from "./api";
import type {
  Notification,
  NotificationResponse,
} from "../types/notification";

export const getNotifications = async (
  page = 1,
  limit = 10
): Promise<NotificationResponse> => {
  const response = await api.get("/notifications", {
    params: { page, limit },
  });

  return response.data;
};

export const getUnreadNotificationCount = async (): Promise<number> => {
  const response = await api.get("/notifications/unread-count");
  return response.data.count;
};

export const markNotificationAsRead = async (
  notificationId: string
): Promise<Notification> => {
  const response = await api.patch(
    `/notifications/${notificationId}/read`
  );

  return response.data.notification;
};

export const markAllNotificationsAsRead = async (): Promise<void> => {
  await api.patch("/notifications/read-all");
};
