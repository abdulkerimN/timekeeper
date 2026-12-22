
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import session from "express-session";
import MongoStore from "connect-mongo";

import { createServer } from "http";
import { Server } from "socket.io";

import connectDB from "./config/database";

import authRoutes from "./routes/authRoutes";
import scheduleRoutes from "./routes/scheduleRoutes";
import deadlineRoutes from "./routes/deadlineRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import userRoutes from "./routes/userRoutes";

import { startNotificationSubscriber } from "./realtime/notificationSubscriber";
import { verifySocketToken } from "./realtime/socketToken";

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

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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

// HEALTH CHECK
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "TimeKeeper API is running 🦊",
  });
});

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/deadlines", deadlineRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);

// HTTP SERVER
const httpServer = createServer(app);

// SOCKET.IO SERVER
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: false,
  },
});

// SOCKET AUTHENTICATION
io.use((socket, next) => {
  const token = socket.handshake.auth
    ? socket.handshake.auth.token
    : undefined;

  if (typeof token !== "string" || !token) {
    next(new Error("Authentication required."));
    return;
  }

  const userId = verifySocketToken(token);

  if (!userId) {
    next(new Error("Invalid or expired socket token."));
    return;
  }

  socket.data.userId = userId;

  next();
});

// SOCKET CONNECTION
io.on("connection", (socket) => {
  const userId = socket.data.userId as string;

  socket.join(`user:${userId}`);

  console.log(`🔌 User connected to notifications: ${userId}`);

  socket.on("disconnect", (reason) => {
    console.log(
      `🔌 User disconnected from notifications: ${userId} (${reason})`
    );
  });
});

// REDIS NOTIFICATION SUBSCRIBER
startNotificationSubscriber(io);

// START SERVER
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
      console.log("🔔 Socket.IO: Configured");
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Failed to start TimeKeeper:", error);
    process.exit(1);
  }
};

startServer();
