
import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

const redis = new Redis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

// Redis connection events
redis.on("connect", () => {
  console.log("Redis connected successfully!");
});

redis.on("error", (error) => {
  console.error("Redis connection error:", error.message);
});

export default redis;
