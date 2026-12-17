
import "dotenv/config";

import { Worker, Job } from "bullmq";

import redisConnection from "../config/redis";
import connectDB from "../config/database";

import Reminder from "../models/Reminder";
import Deadline from "../models/Deadline";
import Schedule from "../models/Schedule";
import Notification from "../models/Notification";

import type { ReminderJobData } from "./reminderQueue";
import { publishNotification } from "../realtime/notificationPublisher";
let databaseConnected = false;

const ensureDatabaseConnection = async (): Promise<void> => {
  if (!databaseConnected) {
    await connectDB();
    databaseConnected = true;
  }
};

const processReminder = async (
  job: Job<ReminderJobData>
): Promise<void> => {
  const { reminderId } = job.data;

  try {
    // Connect to MongoDB before querying.
    await ensureDatabaseConnection();

    // Retrieve the actual reminder.
    const reminder = await Reminder.findById(reminderId);

    if (!reminder) {
      console.log(`Reminder ${reminderId} no longer exists.`);
      return;
    }

    // Skip reminders that have already been processed or cancelled.
    if (
      reminder.status === "sent" ||
      reminder.status === "cancelled" ||
      reminder.status === "failed"
    ) {
      return;
    }

    // Only in-app notifications are currently supported.
    if (reminder.channel !== "in_app") {
      reminder.status = "failed";
      reminder.lastError =
        "This notification channel is not implemented yet.";
      await reminder.save();
      return;
    }

    reminder.status = "processing";
    reminder.attempts += 1;
    await reminder.save();

    let title = "";
    let message = "";

    let notificationType:
      | "deadline_reminder"
      | "schedule_reminder";

    let relatedEntityType: "deadline" | "schedule";
    let relatedEntityId;

    // Handle deadline reminders.
    if (reminder.deadline) {
      const deadline = await Deadline.findOne({
        _id: reminder.deadline,
        user: reminder.user,
      });

      if (!deadline || deadline.status !== "pending") {
        reminder.status = "cancelled";
        await reminder.save();
        return;
      }

      title = `Deadline reminder: ${deadline.title}`;

      message = `Your deadline "${deadline.title}" is approaching. It is due on ${deadline.dueAt.toLocaleString()}.`;

      notificationType = "deadline_reminder";
      relatedEntityType = "deadline";
      relatedEntityId = deadline._id;
    }

    // Handle schedule reminders.
    else if (reminder.schedule) {
      const schedule = await Schedule.findOne({
        _id: reminder.schedule,
        user: reminder.user,
      });

      if (!schedule) {
        reminder.status = "cancelled";
        await reminder.save();
        return;
      }

      title = `Upcoming schedule: ${schedule.title}`;

      message = `Your schedule "${schedule.title}" is coming up at ${schedule.startAt.toLocaleString()}.`;

      notificationType = "schedule_reminder";
      relatedEntityType = "schedule";
      relatedEntityId = schedule._id;
    }

    // Reminder must have exactly one associated entity.
    else {
      reminder.status = "cancelled";
      reminder.lastError =
        "Reminder has no associated deadline or schedule.";
      await reminder.save();
      return;
    }

    // Create notification. The unique reminder index prevents duplicates.
   
let notification = await Notification.findOne({
  reminder: reminder._id,
});

if (!notification) {
  try {
    notification = await Notification.create({
      user: reminder.user,
      reminder: reminder._id,
      type: notificationType,
      title,
      message,
      isRead: false,
      relatedEntityType,
      relatedEntityId,
    });
  } catch (error) {
    const isDuplicate =
      error !== null &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000;

    if (!isDuplicate) {
      throw error;
    }

    notification = await Notification.findOne({
      reminder: reminder._id,
    });
  }
}

if (notification) {
  await publishNotification({
    userId: reminder.user.toString(),
    notification: notification.toObject(),
  });
}


    // Mark reminder as successfully sent.
    reminder.status = "sent";
    reminder.sentAt = new Date();
    reminder.lastError = undefined;

    await reminder.save();

    console.log(`✅ Reminder processed: ${reminderId}`);
  } catch (error) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : "Unknown reminder processing error.";

    const maximumAttempts = Number(job.opts.attempts || 1);
    const isFinalAttempt =
      job.attemptsMade + 1 >= maximumAttempts;

    // Update reminder status based on retry availability.
    await Reminder.findByIdAndUpdate(reminderId, {
      $set: {
        status: isFinalAttempt ? "failed" : "pending",
        lastError: errorMessage.slice(0, 500),
      },
    });

    console.error(`❌ Reminder processing failed: ${reminderId}`);
    console.error(errorMessage);

    // BullMQ handles the retry.
    throw error;
  }
};

// Create the background worker.
const reminderWorker = new Worker<ReminderJobData>(
  "timekeeper-reminders",
  processReminder,
  {
    connection: redisConnection,
    concurrency: 5,
  }
);

reminderWorker.on("ready", () => {
  console.log("✅ TimeKeeper reminder worker is ready!");
});

reminderWorker.on("completed", (job) => {
  console.log(`Reminder job completed: ${job.id}`);
});

reminderWorker.on("failed", (job, error) => {
  console.error(
    `Reminder job failed: ${job ? job.id : "unknown"}`
  );
  console.error(error.message);
});

reminderWorker.on("error", (error) => {
  console.error("Reminder worker error:", error);
});

// Gracefully close the worker.
const shutdown = async (): Promise<void> => {
  console.log("Shutting down reminder worker...");

  await reminderWorker.close();
  await redisConnection.quit();

  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log("🦊 TimeKeeper reminder worker starting...");
