
import Schedule from "../models/Schedule";

import {
  scheduleScheduleReminders,
  cancelScheduleReminders,
} from "./reminderService";

interface ReminderSettings {
  enabled: boolean;
  offsetsMinutes?: number[];
}

interface ScheduleData {
  title?: string;
  description?: string;
  category?: string;
  location?: string;
  startAt?: Date;
  endAt?: Date;
  timezone?: string;
  isAllDay?: boolean;
  status?: "scheduled" | "completed" | "cancelled";
  reminderSettings?: ReminderSettings;
}

export const createSchedule = async (
  userId: string,
  data: ScheduleData
) => {
  const schedule = await Schedule.create({
    ...data,
    user: userId,
  });

  try {
    if (schedule.status === "scheduled") {
      await scheduleScheduleReminders(
        userId,
        schedule._id.toString(),
        schedule.startAt
      );
    }
  } catch (error) {
    await Schedule.findByIdAndDelete(schedule._id);
    throw error;
  }

  return schedule;
};

export const getUserSchedules = async (userId: string) => {
  return await Schedule.find({ user: userId }).sort({
    startAt: 1,
  });
};

export const getScheduleById = async (
  scheduleId: string,
  userId: string
) => {
  return await Schedule.findOne({
    _id: scheduleId,
    user: userId,
  });
};

export const updateSchedule = async (
  scheduleId: string,
  userId: string,
  data: ScheduleData
) => {
  const existingSchedule = await Schedule.findOne({
    _id: scheduleId,
    user: userId,
  });

  if (!existingSchedule) {
    return null;
  }

  const schedule = await Schedule.findOneAndUpdate(
    {
      _id: scheduleId,
      user: userId,
    },
    { $set: data },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!schedule) {
    return null;
  }

  const startDateChanged =
    data.startAt !== undefined &&
    new Date(data.startAt).getTime() !==
      existingSchedule.startAt.getTime();

  const reminderSettingsChanged =
    data.reminderSettings !== undefined;

  const becameInactive =
    data.status === "completed" ||
    data.status === "cancelled";

  const becameScheduled =
    data.status === "scheduled" &&
    existingSchedule.status !== "scheduled";

  if (
    becameInactive ||
    startDateChanged ||
    becameScheduled ||
    reminderSettingsChanged
  ) {
    if (schedule.status === "scheduled") {
      await scheduleScheduleReminders(
        userId,
        scheduleId,
        schedule.startAt
      );
    } else {
      await cancelScheduleReminders(scheduleId);
    }
  }

  return schedule;
};

export const deleteSchedule = async (
  scheduleId: string,
  userId: string
) => {
  const schedule = await Schedule.findOneAndDelete({
    _id: scheduleId,
    user: userId,
  });

  if (schedule) {
    await cancelScheduleReminders(scheduleId);
  }

  return schedule;
};
