import "dotenv/config";
import redisConnection from "./redis";

const testRedis = async (): Promise<void> => {
  try {
    const response = await redisConnection.ping();

    console.log("Redis PING response:", response);

    await redisConnection.quit();
    process.exit(0);
  } catch (error) {
    console.error("Redis test failed:", error);
    await redisConnection.quit();
    process.exit(1);
  }
};

testRedis();