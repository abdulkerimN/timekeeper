
import mongoose, { Types } from "mongoose";

interface IReminderSettings {
  enabled: boolean;
  offsetsMinutes: number[];
}

interface IDeadline {
  user: Types.ObjectId;
  title: string;
  description?: string;
  category: "study" | "work" | "personal" | "application" | "other";
  dueAt: Date;
  timezone: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "pending" | "completed" | "archived";
  completedAt?: Date;
  reminderSettings?: IReminderSettings;
  createdAt?: Date;
  updatedAt?: Date;
}

const deadlineSchema = new mongoose.Schema<IDeadline>(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    category: {
      type: String,
      enum: ["study", "work", "personal", "application", "other"],
      default: "personal",
    },
    dueAt: {
      type: Date,
      required: true,
    },
    timezone: {
      type: String,
      required: true,
      default: "Africa/Addis_Ababa",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["pending", "completed", "archived"],
      default: "pending",
    },
    completedAt: {
      type: Date,
    },
    reminderSettings: {
      enabled: {
        type: Boolean,
        default: true,
      },
      offsetsMinutes: {
        type: [Number],
        default: undefined,
        validate: {
          validator: (values: number[]) =>
            values.every(
              (value) =>
                Number.isInteger(value) &&
                value > 0 &&
                value <= 525600
            ),
          message: "Reminder offsets must be positive whole minutes up to 365 days.",
        },
      },
    },
  },
  {
    timestamps: true,
  }
);

deadlineSchema.index({ user: 1, dueAt: 1 });
deadlineSchema.index({ user: 1, status: 1 });

const Deadline =
  mongoose.models.Deadline ||
  mongoose.model<IDeadline>("Deadline", deadlineSchema);

export default Deadline;
