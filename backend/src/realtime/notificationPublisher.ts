
import redisConnection from "../config/redis";

const notificationPublisher = redisConnection.duplicate();

interface NotificationEvent {
  userId: string;
  notification: Record<string, unknown>;
}

export const publishNotification = async (
  event: NotificationEvent
): Promise<void> => {
  await notificationPublisher.publish(
    "timekeeper:notifications",
    JSON.stringify(event)
  );
};
