
import { Queue } from "bullmq";
import redisConnection from "../config/redis";

export interface ReminderJobData {
  reminderId: string;
}

const reminderQueue = new Queue<ReminderJobData>(
  "timekeeper-reminders",
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000,
      },
      removeOnComplete: true,
      removeOnFail: 1000,
    },
  }
);

// Add a reminder to the background queue.
export const scheduleReminderJob = async (
  reminderId: string,
  scheduledFor: Date
): Promise<void> => {
  const existingJob = await reminderQueue.getJob(reminderId);

  if (existingJob) {
    await existingJob.remove();
  }

  const delay = Math.max(0, scheduledFor.getTime() - Date.now());

  await reminderQueue.add(
    "process-reminder",
    { reminderId },
    {
      jobId: reminderId,
      delay,
    }
  );
};

// Remove a reminder from the background queue.
export const removeReminderJob = async (
  reminderId: string
): Promise<void> => {
  const existingJob = await reminderQueue.getJob(reminderId);

  if (existingJob) {
    await existingJob.remove();
  }
};

export default reminderQueue;
