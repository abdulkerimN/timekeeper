
import "dotenv/config";

import mongoose from "mongoose";

import connectDB from "./database";
import redisConnection from "./redis";

import Deadline from "../models/Deadline";
import Reminder from "../models/Reminder";

import reminderQueue, {
  scheduleReminderJob,
} from "../jobs/reminderQueue";

const testReminder = async (): Promise<void> => {
  try {
    await connectDB();

    // Find an existing pending deadline.
    const deadline = await Deadline.findOne({
      status: "pending",
    }).sort({ createdAt: -1 });

    if (!deadline) {
      console.log("No pending deadline found.");
      console.log("Create a pending deadline before running this test.");
      return;
    }

    // Schedule this test reminder 15 seconds from now.
    const scheduledFor = new Date(Date.now() + 15000);

    const reminder = await Reminder.create({
      user: deadline.user,
      deadline: deadline._id,
      scheduledFor,
      channel: "in_app",
      status: "pending",
      attempts: 0,
      deduplicationKey:
        `manual-test:${deadline._id}:${Date.now()}`,
    });

    await scheduleReminderJob(
      reminder._id.toString(),
      scheduledFor
    );

    reminder.jobId = reminder._id.toString();
    await reminder.save();

    console.log("-----------------------------------");
    console.log("✅ Test reminder created!");
    console.log("Deadline:", deadline.title);
    console.log("Reminder ID:", reminder._id.toString());
    console.log("Scheduled for:", scheduledFor.toLocaleString());
    console.log("Wait approximately 15 seconds.");
    console.log("-----------------------------------");
  } catch (error) {
    console.error("Test reminder failed:", error);
    process.exitCode = 1;
  } finally {
    await reminderQueue.close();
    await redisConnection.quit();
    await mongoose.disconnect();
  }
};

testReminder();
