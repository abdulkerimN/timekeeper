
import { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";

import {
  createDeadline,
  getUserDeadlines,
  getDeadlineById,
  updateDeadline,
  deleteDeadline,
} from "../services/deadlineService";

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

const deadlineBaseSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional().default(""),
  category: z.enum([
    "study",
    "work",
    "personal",
    "application",
    "other",
  ]).optional().default("personal"),
  dueAt: z.coerce.date(),
  timezone: z.string().trim().min(1).optional().default("Africa/Addis_Ababa"),
  priority: z.enum([
    "low",
    "medium",
    "high",
    "urgent",
  ]).optional().default("medium"),
  reminderSettings: reminderSettingsSchema.optional(),
});

const deadlineSchema = deadlineBaseSchema;

const updateDeadlineSchema = deadlineBaseSchema.extend({
  status: z.enum(["pending", "completed", "archived"]).optional(),
}).partial();

interface DeadlineUpdateData {
  title?: string;
  description?: string;
  category?: "study" | "work" | "personal" | "application" | "other";
  dueAt?: Date;
  timezone?: string;
  priority?: "low" | "medium" | "high" | "urgent";
  status?: "pending" | "completed" | "archived";
  completedAt?: Date | null;
  reminderSettings?: {
    enabled: boolean;
    offsetsMinutes?: number[];
  };
}

// CREATE DEADLINE
export const createDeadlineController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = deadlineSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Invalid deadline information.",
        errors: result.error.flatten(),
      });
      return;
    }

    const deadline = await createDeadline(
      req.session.userId as string,
      result.data
    );

    res.status(201).json({
      success: true,
      message: "Deadline created successfully.",
      deadline,
    });
  } catch (error) {
    console.error("Create deadline error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create deadline.",
    });
  }
};

// GET ALL DEADLINES
export const getDeadlinesController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const deadlines = await getUserDeadlines(
      req.session.userId as string
    );

    res.status(200).json({
      success: true,
      count: deadlines.length,
      deadlines,
    });
  } catch (error) {
    console.error("Get deadlines error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve deadlines.",
    });
  }
};

// GET SINGLE DEADLINE
export const getDeadlineController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const deadlineId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(deadlineId)) {
      res.status(400).json({
        success: false,
        message: "Invalid deadline ID.",
      });
      return;
    }

    const deadline = await getDeadlineById(
      deadlineId,
      req.session.userId as string
    );

    if (!deadline) {
      res.status(404).json({
        success: false,
        message: "Deadline not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      deadline,
    });
  } catch (error) {
    console.error("Get deadline error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve deadline.",
    });
  }
};

// UPDATE DEADLINE
export const updateDeadlineController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const deadlineId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(deadlineId)) {
      res.status(400).json({
        success: false,
        message: "Invalid deadline ID.",
      });
      return;
    }

    const result = updateDeadlineSchema.safeParse(req.body);

    if (!result.success || Object.keys(req.body).length === 0) {
      res.status(400).json({
        success: false,
        message: "Invalid deadline information.",
        errors: result.success ? undefined : result.error.flatten(),
      });
      return;
    }

    const existingDeadline = await getDeadlineById(
      deadlineId,
      req.session.userId as string
    );

    if (!existingDeadline) {
      res.status(404).json({
        success: false,
        message: "Deadline not found.",
      });
      return;
    }

    const updateData: DeadlineUpdateData = {
      ...result.data,
    };

    if (updateData.status === "completed") {
      updateData.completedAt = new Date();
    } else if (
      updateData.status === "pending" ||
      updateData.status === "archived"
    ) {
      updateData.completedAt = null;
    }

    const deadline = await updateDeadline(
      deadlineId,
      req.session.userId as string,
      updateData
    );

    res.status(200).json({
      success: true,
      message: "Deadline updated successfully.",
      deadline,
    });
  } catch (error) {
    console.error("Update deadline error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update deadline.",
    });
  }
};

// DELETE DEADLINE
export const deleteDeadlineController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const deadlineId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(deadlineId)) {
      res.status(400).json({
        success: false,
        message: "Invalid deadline ID.",
      });
      return;
    }

    const deadline = await deleteDeadline(
      deadlineId,
      req.session.userId as string
    );

    if (!deadline) {
      res.status(404).json({
        success: false,
        message: "Deadline not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Deadline deleted successfully.",
    });
  } catch (error) {
    console.error("Delete deadline error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete deadline.",
    });
  }
};
