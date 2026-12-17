
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import session from "express-session";
import MongoStore from "connect-mongo";

import connectDB from "./config/database";
import authRoutes from "./routes/authRoutes";
import scheduleRoutes from "./routes/scheduleRoutes";
import deadlineRoutes from "./routes/deadlineRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import { createServer } from "http";
import { Server } from "socket.io";
import { Request, Response } from "express";

import { startNotificationSubscriber } from "./realtime/notificationSubscriber";
import { ParamsDictionary, NextFunction } from "express-serve-static-core";
import { ParsedQs } from "qs";
import userRoutes from "./routes/userRoutes";

const app = express();

const PORT = process.env.PORT || 5000;
const SESSION_SECRET = process.env.SESSION_SECRET;
const MONGODB_URI = process.env.MONGODB_URI;

if (!SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing from environment variables.");
}

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing from environment variables.");
}

// Trust the production reverse proxy when deployed.
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Request parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
const sessionMiddleware = session({
  name: "timekeeper.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: MONGODB_URI,
    collectionName: "sessions",
    ttl: 14 * 24 * 60 * 60,
  }),
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: "/",
  },
});

app.use(sessionMiddleware);

// Health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "TimeKeeper API is running 🦊",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/deadlines", deadlineRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);
// Start application


const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  },
});

// Reuse Express sessions to authenticate Socket.IO connections.
io.engine.use((req: express.Request<ParamsDictionary, any, any, ParsedQs, Record<string, any>>, res: express.Response<any, Record<string, any>>, next: NextFunction) => {
  sessionMiddleware(req as Request, res as Response, next);
});

// Allow each authenticated user to join their private room.
io.on("connection", (socket) => {
  const request = socket.request as typeof socket.request & {
    session?: {
      userId?: string;
    };
  };

  const userId = request.session
    ? request.session.userId
    : undefined;

  if (!userId) {
    socket.disconnect(true);
    return;
  }

  socket.join(`user:${userId}`);

  console.log(`🔌 User connected to notifications: ${userId}`);
});

startNotificationSubscriber(io);

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    httpServer.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log("🦊 TimeKeeper Backend Started");
      console.log(`🚀 Server: http://localhost:${PORT}`);
      console.log(`🌐 Client: ${process.env.CLIENT_URL}`);
      console.log("🍃 Database: Connected");
      console.log("🔐 Authentication: Configured");
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start TimeKeeper:", error);
    process.exit(1);
  }
};

startServer();
