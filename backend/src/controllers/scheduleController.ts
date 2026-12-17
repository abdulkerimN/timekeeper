
import { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";

import {
  createSchedule,
  getUserSchedules,
  getScheduleById,
  updateSchedule,
  deleteSchedule,
} from "../services/scheduleService";

const reminderSettingsSchema = z.object({
  enabled: z.boolean(),
  offsetsMinutes: z
    .array(
      z.number()
        .int()
        .positive()
        .max(525600)
    )
    .max(10)
    .optional(),
});

const scheduleBaseSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().default(""),
  category: z.string().trim().max(50).optional().default("Personal"),
  location: z.string().trim().max(150).optional().default(""),
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
  timezone: z.string().trim().min(1).optional().default("Africa/Addis_Ababa"),
  isAllDay: z.boolean().optional().default(false),
  reminderSettings: reminderSettingsSchema.optional(),
});

const scheduleSchema = scheduleBaseSchema.refine(
  (data) => data.endAt > data.startAt,
  {
    message: "End time must be after start time.",
    path: ["endAt"],
  }
);

const updateScheduleSchema = scheduleBaseSchema.extend({
  status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
}).partial();

export const createScheduleController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = scheduleSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid schedule information.",
        errors: result.error.flatten(),
      });
      return;
    }

    const schedule = await createSchedule(
      req.session.userId as string,
      result.data
    );

    res.status(201).json({
      success: true,
      message: "Schedule created successfully.",
      schedule,
    });
  } catch (error) {
    console.error("Create schedule error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create schedule.",
    });
  }
};

export const getSchedulesController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const schedules = await getUserSchedules(
      req.session.userId as string
    );

    res.status(200).json({
      success: true,
      count: schedules.length,
      schedules,
    });
  } catch (error) {
    console.error("Get schedules error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve schedules.",
    });
  }
};

export const getScheduleController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const scheduleId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(scheduleId)) {
      res.status(400).json({
        success: false,
        message: "Invalid schedule ID.",
      });
      return;
    }

    const schedule = await getScheduleById(
      scheduleId,
      req.session.userId as string
    );

    if (!schedule) {
      res.status(404).json({
        success: false,
        message: "Schedule not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      schedule,
    });
  } catch (error) {
    console.error("Get schedule error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve schedule.",
    });
  }
};

export const updateScheduleController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const scheduleId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(scheduleId)) {
      res.status(400).json({
        success: false,
        message: "Invalid schedule ID.",
      });
      return;
    }

    const result = updateScheduleSchema.safeParse(req.body);

    if (!result.success || Object.keys(req.body).length === 0) {
      res.status(400).json({
        success: false,
        message: "Invalid schedule information.",
        errors: result.success ? undefined : result.error.flatten(),
      });
      return;
    }

    const existingSchedule = await getScheduleById(
      scheduleId,
      req.session.userId as string
    );

    if (!existingSchedule) {
      res.status(404).json({
        success: false,
        message: "Schedule not found.",
      });
      return;
    }

    const newStartAt = result.data.startAt || existingSchedule.startAt;
    const newEndAt = result.data.endAt || existingSchedule.endAt;

    if (newEndAt <= newStartAt) {
      res.status(400).json({
        success: false,
        message: "End time must be after start time.",
      });
      return;
    }

    const schedule = await updateSchedule(
      scheduleId,
      req.session.userId as string,
      result.data
    );

    res.status(200).json({
      success: true,
      message: "Schedule updated successfully.",
      schedule,
    });
  } catch (error) {
    console.error("Update schedule error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update schedule.",
    });
  }
};

export const deleteScheduleController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const scheduleId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(scheduleId)) {
      res.status(400).json({
        success: false,
        message: "Invalid schedule ID.",
      });
      return;
    }

    const schedule = await deleteSchedule(
      scheduleId,
      req.session.userId as string
    );

    if (!schedule) {
      res.status(404).json({
        success: false,
        message: "Schedule not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Schedule deleted successfully.",
    });
  } catch (error) {
    console.error("Delete schedule error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete schedule.",
    });
  }
};
