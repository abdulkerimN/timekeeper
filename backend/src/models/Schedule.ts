
import mongoose, { Types } from "mongoose";

interface IReminderSettings {
  enabled: boolean;
  offsetsMinutes: number[];
}

interface ISchedule {
  user: Types.ObjectId;
  title: string;
  description?: string | undefined;
  category: "Personal" | "Study" | "Work" | "Health" | "Meeting" | "Other";
  location?: string | undefined;
  startAt: Date;
  endAt: Date;
  timezone: string;
  isAllDay: boolean;
  status: "scheduled" | "completed" | "cancelled";
  reminderSettings?: IReminderSettings;
  createdAt?: Date;
  updatedAt?: Date;
}

const scheduleSchema = new mongoose.Schema<ISchedule>(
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
      enum: ["Personal", "Study", "Work", "Health", "Meeting", "Other"],
      default: "Personal",
    },
    location: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    timezone: {
      type: String,
      required: true,
      default: "Africa/Addis_Ababa",
    },
    isAllDay: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["scheduled", "completed", "cancelled"],
      default: "scheduled",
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

scheduleSchema.pre("validate", function () {
  if (this.startAt && this.endAt && this.endAt < this.startAt) {
    this.invalidate("endAt", "endAt must be after or equal to startAt");
  }
});

scheduleSchema.index({ user: 1, startAt: 1 });

const Schedule =
  mongoose.models.Schedule ||
  mongoose.model<ISchedule>("Schedule", scheduleSchema);

export default Schedule;
