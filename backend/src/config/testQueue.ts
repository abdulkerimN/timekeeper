
import "dotenv/config";

import reminderQueue from "../jobs/reminderQueue";
import redisConnection from "./redis";

const testQueue = async (): Promise<void> => {
  try {
    await reminderQueue.waitUntilReady();

    console.log("✅ BullMQ connected to Upstash Redis!");

    const job = await reminderQueue.add(
      "connection-test",
      { reminderId: "test-reminder-id" }
    );

    console.log("✅ Test job added:", job.id);

    await job.remove();

    console.log("✅ Test job removed successfully!");
  } catch (error) {
    console.error("❌ BullMQ test failed:", error);
    process.exitCode = 1;
  } finally {
    await reminderQueue.close();
    await redisConnection.quit();
  }
};

testQueue();
