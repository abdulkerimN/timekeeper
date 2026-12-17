
import Reminder from "../models/Reminder";
import Deadline from "../models/Deadline";
import Schedule from "../models/Schedule";
import {
  scheduleReminderJob,
  removeReminderJob,
} from "../jobs/reminderQueue";

type ReminderTarget = "deadline" | "schedule";

interface ReminderPlan {
  userId: string;
  targetType: ReminderTarget;
  targetId: string;
  targetAt: Date;
}

const DAY = 24 * 60;
const HOUR = 60;

const DEFAULT_DEADLINE_OFFSETS = [
  5 * DAY,
  3 * DAY,
  2 * DAY,
  1 * DAY,
  1 * HOUR,
];

const DEFAULT_SCHEDULE_OFFSETS = [
  1 * DAY,
  1 * HOUR,
];

// Cancel pending reminders belonging to a deadline or schedule.
const cancelTargetReminders = async (
  targetType: ReminderTarget,
  targetId: string
): Promise<void> => {
  const targetField =
    targetType === "deadline" ? "deadline" : "schedule";

  const reminders = await Reminder.find({
    [targetField]: targetId,
    status: { $in: ["pending", "processing"] },
  });

  await Reminder.updateMany(
    {
      [targetField]: targetId,
      status: { $in: ["pending", "processing"] },
    },
    {
      $set: { status: "cancelled" },
    }
  );

  for (const reminder of reminders) {
    try {
      await removeReminderJob(reminder._id.toString());
    } catch (error) {
      console.error(
        `Could not remove BullMQ job for reminder ${reminder._id}:`,
        error
      );
    }
  }
};

// Create or restore reminders and register their BullMQ jobs.
const createReminderPlan = async (
  plan: ReminderPlan
): Promise<void> => {
  const { userId, targetType, targetId, targetAt } = plan;

  const targetField =
    targetType === "deadline" ? "deadline" : "schedule";

  // Load the target's custom reminder settings.
  const target =
    targetType === "deadline"
      ? await Deadline.findOne({
          _id: targetId,
          user: userId,
        }).select("reminderSettings")
      : await Schedule.findOne({
          _id: targetId,
          user: userId,
        }).select("reminderSettings");

  if (!target) {
    return;
  }

  const settings = target.reminderSettings;

  // Cancel existing pending reminders before applying new settings.
  if (settings && settings.enabled === false) {
    await cancelTargetReminders(targetType, targetId);
    return;
  }

  await cancelTargetReminders(targetType, targetId);

  // Use custom reminder times when provided.
  // Otherwise, preserve the original default reminder times.
  const offsets =
    settings &&
    Array.isArray(settings.offsetsMinutes)
      ? settings.offsetsMinutes
      : targetType === "deadline"
        ? DEFAULT_DEADLINE_OFFSETS
        : DEFAULT_SCHEDULE_OFFSETS;

  for (const offsetMinutes of offsets) {
    const scheduledFor = new Date(
      targetAt.getTime() - offsetMinutes * 60 * 1000
    );

    // Do not schedule reminders whose trigger time has passed.
    if (scheduledFor.getTime() <= Date.now()) {
      continue;
    }

    const deduplicationKey =
      `${targetType}:${targetId}:in_app:${scheduledFor.toISOString()}`;

    let reminder = await Reminder.findOne({
      deduplicationKey,
    });

    if (reminder) {
      // Never recreate a notification that was already sent.
      if (reminder.status === "sent") {
        continue;
      }

      // Restore a previously cancelled or failed reminder.
      if (
        reminder.status === "cancelled" ||
        reminder.status === "failed"
      ) {
        reminder.status = "pending";
        reminder.attempts = 0;
        reminder.lastError = undefined;
        reminder.scheduledFor = scheduledFor;

        await reminder.save();
      }
    } else {
      try {
        reminder = await Reminder.create({
          user: userId,
          [targetField]: targetId,
          scheduledFor,
          channel: "in_app",
          status: "pending",
          attempts: 0,
          deduplicationKey,
        });
      } catch (error) {
        // Another request may have created the same reminder.
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === 11000
        ) {
          reminder = await Reminder.findOne({
            deduplicationKey,
          });
        } else {
          throw error;
        }
      }
    }

    if (!reminder || reminder.status !== "pending") {
      continue;
    }

    try {
      await scheduleReminderJob(
        reminder._id.toString(),
        scheduledFor
      );

      reminder.jobId = reminder._id.toString();
      await reminder.save();
    } catch (error) {
      reminder.status = "failed";
      reminder.lastError =
        error instanceof Error
          ? error.message.slice(0, 500)
          : "Failed to add reminder to the background queue.";

      await reminder.save();
      throw error;
    }
  }
};

// Public functions used by deadlineService and scheduleService.
export const scheduleDeadlineReminders = async (
  userId: string,
  deadlineId: string,
  dueAt: Date
): Promise<void> => {
  await createReminderPlan({
    userId,
    targetType: "deadline",
    targetId: deadlineId,
    targetAt: dueAt,
  });
};

export const scheduleScheduleReminders = async (
  userId: string,
  scheduleId: string,
  startAt: Date
): Promise<void> => {
  await createReminderPlan({
    userId,
    targetType: "schedule",
    targetId: scheduleId,
    targetAt: startAt,
  });
};

export const cancelDeadlineReminders = async (
  deadlineId: string
): Promise<void> => {
  await cancelTargetReminders("deadline", deadlineId);
};

export const cancelScheduleReminders = async (
  scheduleId: string
): Promise<void> => {
  await cancelTargetReminders("schedule", scheduleId);
};
