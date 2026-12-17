
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";

import User from "../models/User";

const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(50),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

const createSession = (req: Request, userId: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) {
        reject(error);
        return;
      }

      req.session.userId = userId;

      req.session.save((saveError) => {
        if (saveError) {
          reject(saveError);
          return;
        }

        resolve();
      });
    });
  });
};

// REGISTER
export const register = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid registration information.",
        errors: validation.error.issues.map((issue) => issue.message),
      });
      return;
    }

    const { displayName, email, password } = validation.data;
    const normalizedEmail = email.toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      displayName,
      email: normalizedEmail,
      passwordHash,
    });

    await createSession(req, user._id.toString());

    res.status(201).json({
      success: true,
      message: "Account created successfully!",
      user: {
  id: user._id.toString(),
  displayName: user.displayName,
  email: user.email,
  profileImage: user.profileImage || "",
  timezone: user.timezone,
  companion: user.companion,
  isEmailVerified: user.isEmailVerified,
  preferences: user.preferences,
  createdAt: user.createdAt,
},
    });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create your account.",
    });
  }
};

// LOGIN
export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid email and password.",
      });
      return;
    }

    const { email, password } = validation.data;

    const user = await User.findOne({
      email: email.toLowerCase(),
    }).select("+passwordHash");

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    await createSession(req, user._id.toString());

    res.status(200).json({
      success: true,
      message: "Login successful!",
      user: {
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
},
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to log in.",
    });
  }
};

// LOGOUT
export const logout = (
  req: Request,
  res: Response
): void => {
  req.session.destroy((error) => {
    if (error) {
      res.status(500).json({
        success: false,
        message: "Unable to log out.",
      });
      return;
    }

    res.clearCookie("timekeeper.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  });
};

// GET CURRENT USER
export const getMe = async (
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
      user: {
        id: user._id.toString(),
        displayName: user.displayName,
        email: user.email,
        timezone: user.timezone,
        companion: user.companion,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    console.error("Get current user error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve your account.",
    });
  }
};
