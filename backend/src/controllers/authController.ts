
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";

import User from "../models/User";
import { createSocketToken } from "../realtime/socketToken";

// CREATE SESSION
const createSession = (
  req: Request,
  userId: string
): Promise<void> => {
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
    const schema = z.object({
      displayName: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(8),
    });

    const validatedData = schema.parse(req.body);

    const existingUser = await User.findOne({
      email: validatedData.email.toLowerCase(),
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(
      validatedData.password,
      12
    );

    const user = await User.create({
      displayName: validatedData.displayName,
      email: validatedData.email.toLowerCase(),
      password: hashedPassword,
    });

    await createSession(req, user._id.toString());

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user: {
        id: user._id,
        displayName: user.displayName,
        email: user.email,
        profileImage: user.profileImage,
        timezone: user.timezone,
        companion: user.companion,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    console.error("Register error:", error);

    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid registration details.",
      });
      return;
    }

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
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    });

    const validatedData = schema.parse(req.body);

    const user = await User.findOne({
      email: validatedData.email.toLowerCase(),
    }).select("+password");

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(
      validatedData.password,
      user.password
    );

    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    await createSession(req, user._id.toString());

    res.status(200).json({
      success: true,
      message: "Login successful.",
      user: {
        id: user._id,
        displayName: user.displayName,
        email: user.email,
        profileImage: user.profileImage,
        timezone: user.timezone,
        companion: user.companion,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid login details.",
      });
      return;
    }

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
    const userId = req.session.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        displayName: user.displayName,
        email: user.email,
        profileImage: user.profileImage,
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

// GENERATE SOCKET.IO TOKEN
export const getSocketToken = (
  req: Request,
  res: Response
): void => {
  try {
    const userId = req.session.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const token = createSocketToken(userId);

    res.status(200).json({
      success: true,
      token,
    });
  } catch (error) {
    console.error("Socket token error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to establish notification connection.",
    });
  }
};
