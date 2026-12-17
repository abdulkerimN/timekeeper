
import mongoose from "mongoose";

export type CompanionType = "fox" | "owl" | "bee" | "turtle" | "cat";

interface IUser {
  displayName: string;
  email: string;
  passwordHash: string;
  profileImage?: string;
  timezone: string;
  companion: CompanionType;
  isEmailVerified: boolean;
  preferences: {
    theme: "light" | "dark" | "system";
    emailNotifications: boolean;
    pushNotifications: boolean;
  };
  createdAt?: Date;
  updatedAt?: Date;
  profileImagePublicId?: string;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    profileImage: {
  type: String,
  default: "",
},
profileImagePublicId: {
  type: String,
  default: "",
},
    timezone: {
      type: String,
      required: true,
      default: "Africa/Addis_Ababa",
    },
    companion: {
      type: String,
      enum: ["fox", "owl", "bee", "turtle", "cat"],
      default: "fox",
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    preferences: {
      theme: {
        type: String,
        enum: ["light", "dark", "system"],
        default: "system",
      },
      emailNotifications: {
        type: Boolean,
        default: true,
      },
      pushNotifications: {
        type: Boolean,
        default: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.models.User || mongoose.model<IUser>("User", userSchema);

export default User;
