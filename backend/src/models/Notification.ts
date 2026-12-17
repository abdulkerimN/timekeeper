
import mongoose, { Types } from "mongoose";

interface INotification {
  user: Types.ObjectId;
  type:
    | "deadline_reminder"
    | "deadline_overdue"
    | "schedule_reminder"
    | "system";
  title: string;
  reminder?: Types.ObjectId;
  message: string;
  isRead: boolean;
  readAt?: Date;
  relatedEntityType?: "deadline" | "schedule";
  relatedEntityId?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const notificationSchema = new mongoose.Schema<INotification>(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "deadline_reminder",
        "deadline_overdue",
        "schedule_reminder",
        "system",
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    relatedEntityType: {
      type: String,
      enum: ["deadline", "schedule"],
    },
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    reminder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Reminder",
    },
  },
  {
    timestamps: true,
  }
);

// Find a user's notifications efficiently.
notificationSchema.index({
  user: 1,
  isRead: 1,
  createdAt: -1,
});

// Prevent duplicate notifications for the same reminder.
notificationSchema.index(
  { reminder: 1 },
  {
    unique: true,
    partialFilterExpression: {
      reminder: { $exists: true },
    },
  }
);

const Notification =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", notificationSchema);

export default Notification;
