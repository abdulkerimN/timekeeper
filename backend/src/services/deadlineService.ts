
import Deadline from "../models/Deadline";

import {
  scheduleDeadlineReminders,
  cancelDeadlineReminders,
} from "./reminderService";

interface ReminderSettings {
  enabled: boolean;
  offsetsMinutes?: number[];
}

interface DeadlineData {
  title?: string;
  description?: string;
  category?: "study" | "work" | "personal" | "application" | "other";
  dueAt?: Date;
  timezone?: string;
  priority?: "low" | "medium" | "high" | "urgent";
  status?: "pending" | "completed" | "archived";
  completedAt?: Date | null;
  reminderSettings?: ReminderSettings;
}

export const createDeadline = async (
  userId: string,
  data: DeadlineData
) => {
  const deadline = await Deadline.create({
    ...data,
    user: userId,
  });

  try {
    if (deadline.status === "pending") {
      await scheduleDeadlineReminders(
        userId,
        deadline._id.toString(),
        deadline.dueAt
      );
    }
  } catch (error) {
    await Deadline.findByIdAndDelete(deadline._id);
    throw error;
  }

  return deadline;
};

export const getUserDeadlines = async (userId: string) => {
  return await Deadline.find({ user: userId }).sort({
    dueAt: 1,
  });
};

export const getDeadlineById = async (
  deadlineId: string,
  userId: string
) => {
  return await Deadline.findOne({
    _id: deadlineId,
    user: userId,
  });
};

export const updateDeadline = async (
  deadlineId: string,
  userId: string,
  data: DeadlineData
) => {
  const existingDeadline = await Deadline.findOne({
    _id: deadlineId,
    user: userId,
  });

  if (!existingDeadline) {
    return null;
  }

  const deadline = await Deadline.findOneAndUpdate(
    {
      _id: deadlineId,
      user: userId,
    },
    { $set: data },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!deadline) {
    return null;
  }

  const dueDateChanged =
    data.dueAt !== undefined &&
    new Date(data.dueAt).getTime() !==
      existingDeadline.dueAt.getTime();

  const reminderSettingsChanged =
    data.reminderSettings !== undefined;

  const becameInactive =
    data.status === "completed" ||
    data.status === "archived";

  const becamePending =
    data.status === "pending" &&
    existingDeadline.status !== "pending";

  if (
    becameInactive ||
    dueDateChanged ||
    becamePending ||
    reminderSettingsChanged
  ) {
    if (deadline.status === "pending") {
      await scheduleDeadlineReminders(
        userId,
        deadlineId,
        deadline.dueAt
      );
    } else {
      await cancelDeadlineReminders(deadlineId);
    }
  }

  return deadline;
};

export const deleteDeadline = async (
  deadlineId: string,
  userId: string
) => {
  const deadline = await Deadline.findOneAndDelete({
    _id: deadlineId,
    user: userId,
  });

  if (deadline) {
    await cancelDeadlineReminders(deadlineId);
  }

  return deadline;
};
