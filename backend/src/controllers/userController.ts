
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";

import User from "../models/User";
import Deadline from "../models/Deadline";
import Schedule from "../models/Schedule";
import Reminder from "../models/Reminder";
import Notification from "../models/Notification";

import cloudinary from "../config/cloudinary";
import { removeReminderJob } from "../jobs/reminderQueue";

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(50).optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
  companion: z.enum(["fox", "owl", "bee", "turtle", "cat"]).optional(),
  preferences: z.object({
    theme: z.enum(["light", "dark", "system"]).optional(),
    emailNotifications: z.boolean().optional(),
    pushNotifications: z.boolean().optional(),
  }).optional(),
}).strict();

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(8).max(72),
});

const deleteAccountSchema = z.object({
  currentPassword: z.string().min(1).max(72),
});

const getSafeUser = (user: any) => ({
  id: user._id.toString(),
  displayName: user.displayName,
  email: user.email,
  profileImage: user.profileImage || "",
  timezone: user.timezone,
  companion: user.companion,
  isEmailVerified: user.isEmailVerified,
  preferences: user.preferences,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// GET PROFILE
export const getProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findById(req.session.userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User account not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      user: getSafeUser(user),
    });
  } catch (error) {
    console.error("Get profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your profile.",
    });
  }
};

// UPDATE PROFILE
export const updateProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = updateProfileSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid profile information.",
        errors: validation.error.issues.map((issue) => issue.message),
      });
      return;
    }

    const user = await User.findById(req.session.userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User account not found.",
      });
      return;
    }

    const updates = validation.data;

    if (updates.displayName !== undefined) {
      user.displayName = updates.displayName;
    }

    if (updates.timezone !== undefined) {
      user.timezone = updates.timezone;
    }

    if (updates.companion !== undefined) {
      user.companion = updates.companion;
    }

    if (updates.preferences !== undefined) {
      user.preferences = {
        ...user.preferences,
        ...updates.preferences,
      };
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: getSafeUser(user),
    });
  } catch (error) {
    console.error("Update profile error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update your profile.",
    });
  }
};

// CHANGE PASSWORD
export const changePassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = changePasswordSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Please provide valid password information.",
        errors: validation.error.issues.map((issue) => issue.message),
      });
      return;
    }

    const { currentPassword, newPassword } = validation.data;

    if (currentPassword === newPassword) {
      res.status(400).json({
        success: false,
        message: "Your new password must be different from your current password.",
      });
      return;
    }

    const user = await User.findById(req.session.userId)
      .select("+passwordHash");

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User account not found.",
      });
      return;
    }

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      res.status(400).json({
        success: false,
        message: "Your current password is incorrect.",
      });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);

    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("Change password error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to change your password.",
    });
  }
};

// UPLOAD PROFILE IMAGE
export const uploadProfileImage = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
      return;
    }

    const file = req.file;

    if (!file.buffer) {
      res.status(400).json({
        success: false,
        message: "Uploaded file buffer is missing.",
      });
      return;
    }

    const user = await User.findById(req.session.userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      res.status(500).json({
        success: false,
        message: "Cloudinary configuration is missing.",
      });
      return;
    }

    const uploadResult = await new Promise<{
      secure_url: string;
      public_id: string;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "timekeeper/profile-images",
          resource_type: "image",
          transformation: [
            {
              width: 500,
              height: 500,
              crop: "fill",
              gravity: "face",
            },
          ],
        },
        (error, result) => {
          if (error || !result) {
            reject(error || new Error("Image upload failed."));
            return;
          }

          resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
          });
        }
      );

      stream.end(file.buffer);
    });

    const oldPublicId = user.profileImagePublicId;

    user.profileImage = uploadResult.secure_url;
    user.profileImagePublicId = uploadResult.public_id;

    await user.save();

    if (oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId);
      } catch (deleteError) {
        console.error("Old profile image deletion failed:", deleteError);
      }
    }

    res.status(200).json({
      success: true,
      message: "Profile picture updated successfully.",
      user: getSafeUser(user),
    });
  } catch (error) {
    console.error("Profile image upload error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to upload profile picture.",
    });
  }
};

// DELETE ACCOUNT
export const deleteAccount = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = deleteAccountSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Please enter your current password.",
      });
      return;
    }

    const user = await User.findById(req.session.userId)
      .select("+passwordHash");

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User account not found.",
      });
      return;
    }

    const passwordMatches = await bcrypt.compare(
      validation.data.currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      res.status(400).json({
        success: false,
        message: "Your current password is incorrect.",
      });
      return;
    }

    // Find this user's reminders.
    const reminders = await Reminder.find({
      user: user._id,
    }).select("_id");

    // Mark reminders as cancelled before removing their queue jobs.
    await Reminder.updateMany(
      { user: user._id },
      { $set: { status: "cancelled" } }
    );

    // Remove the corresponding BullMQ jobs from Redis.
    for (const reminder of reminders) {
      try {
        await removeReminderJob(reminder._id.toString());
      } catch (error) {
        // A job may already be active and therefore not removable.
        // The worker will also find that its reminder is cancelled
        // or no longer exists.
        console.error(
          `Could not remove reminder job ${reminder._id}:`,
          error
        );
      }
    }

    // Delete all records belonging to this user.
    await Notification.deleteMany({ user: user._id });
    await Reminder.deleteMany({ user: user._id });
    await Deadline.deleteMany({ user: user._id });
    await Schedule.deleteMany({ user: user._id });

    // Delete the user's Cloudinary profile image, if one exists.
    if (user.profileImagePublicId) {
      try {
        await cloudinary.uploader.destroy(
          user.profileImagePublicId
        );
      } catch (error) {
        console.error("Profile image deletion failed:", error);
      }
    }

    // Delete the user account.
    await User.deleteOne({ _id: user._id });

    // Destroy the current login session.
    req.session.destroy((error) => {
      if (error) {
        console.error("Session destruction error:", error);
      }

      res.clearCookie("connect.sid");

      res.status(200).json({
        success: true,
        message: "Your account has been permanently deleted.",
      });
    });
  } catch (error) {
    console.error("Delete account error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete your account. Please try again.",
    });
  }
};
