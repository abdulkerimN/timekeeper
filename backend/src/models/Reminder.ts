
import mongoose, { Types } from "mongoose";

interface IReminder {
  user: Types.ObjectId;
  deadline?: Types.ObjectId;
  schedule?: Types.ObjectId;
  scheduledFor: Date;
  occurrenceAt?: Date;
  channel: "in_app" | "push" | "email";
  status: "pending" | "processing" | "sent" | "failed" | "cancelled";
  attempts: number;
  sentAt?: Date;
  lastError?: string;
  jobId?: string;
  deduplicationKey: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const reminderSchema = new mongoose.Schema<IReminder>(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    deadline: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deadline",
    },
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
    },
    scheduledFor: {
      type: Date,
      required: true,
      index: true,
    },
    occurrenceAt: {
      type: Date,
    },
    channel: {
      type: String,
      enum: ["in_app", "push", "email"],
      default: "in_app",
    },
    status: {
      type: String,
      enum: ["pending", "processing", "sent", "failed", "cancelled"],
      default: "pending",
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    sentAt: Date,
    lastError: {
      type: String,
      maxlength: 500,
    },
    jobId: String,
    deduplicationKey: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  }
);

reminderSchema.index({ status: 1, scheduledFor: 1 });

const Reminder =
  mongoose.models.Reminder ||
  mongoose.model<IReminder>("Reminder", reminderSchema);

export default Reminder;
