import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error("REDIS_URL is missing from environment variables.");
}

const redisConnection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

redisConnection.on("connect", () => {
  console.log("🔴 Connecting to Upstash Redis...");
});

redisConnection.on("ready", () => {
  console.log("✅ Upstash Redis connected successfully!");
});

redisConnection.on("error", (error) => {
  console.error("❌ Redis connection error:", error.message);
});

export default redisConnection;