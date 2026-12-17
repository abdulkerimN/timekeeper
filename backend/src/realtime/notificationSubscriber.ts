
import { Server } from "socket.io";
import redisConnection from "../config/redis";

const notificationSubscriber = redisConnection.duplicate();

interface NotificationEvent {
  userId: string;
  notification: Record<string, unknown>;
}

export const startNotificationSubscriber = (
  io: Server
): void => {
  notificationSubscriber.subscribe(
    "timekeeper:notifications",
    (error) => {
      if (error) {
        console.error(
          "❌ Failed to subscribe to notification events:",
          error
        );
        return;
      }

      console.log("✅ Notification subscriber is ready!");
    }
  );

  notificationSubscriber.on("message", (channel, message) => {
    if (channel !== "timekeeper:notifications") {
      return;
    }

    try {
      const event = JSON.parse(message) as NotificationEvent;

      if (!event.userId || !event.notification) {
        return;
      }

      io.to(`user:${event.userId}`).emit(
        "notification:new",
        event.notification
      );

      console.log(
        `📨 Real-time notification sent to user ${event.userId}`
      );
    } catch (error) {
      console.error("Failed to process notification event:", error);
    }
  });
};
