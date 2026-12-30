import path from "path";
import { fileURLToPath } from "url";
import Redis from "ioredis";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const isTest = process.env.NODE_ENV === "test";

export const redis = new Redis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379",
  {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
    enableOfflineQueue: false,
    retryStrategy: () => null,
  }
);

let loggedRedisOffline = false;

// Redis connection events
redis.on("connect", () => {
  loggedRedisOffline = false;
  console.log("Redis connected successfully!");
});

redis.on("error", (error) => {
  if (!isTest && !loggedRedisOffline) {
    loggedRedisOffline = true;
    console.warn(
      "[Redis] Unavailable, continuing without cache:",
      error.message
    );
  }
});

// Attempt non-blocking connection outside test mode
if (!isTest) {
  redis.connect().catch(() => {
    // Handled gracefully by error listener
  });
}

export default redis;
