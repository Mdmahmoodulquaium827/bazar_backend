import { redis } from "../config/redis.js";

export const cache = (keyGenerator, ttl = 300) => {
  return async (req, res, next) => {
    if (redis.status !== "ready") {
      res.set("X-Cache", "BYPASS");
      return next();
    }

    try {
      const key = keyGenerator(req);

      // Check whether data exists in Redis
      const cachedData = await redis.get(key);

      if (cachedData) {
        res.set("X-Cache", "HIT");
        return res.status(200).json(JSON.parse(cachedData));
      }

      // Save the original res.json function
      const originalJson = res.json.bind(res);

      // Override res.json to cache successful responses
      res.json = (data) => {
        if (
          redis.status === "ready" &&
          res.statusCode >= 200 &&
          res.statusCode < 300
        ) {
          redis.setex(key, ttl, JSON.stringify(data)).catch((err) => {
            console.warn("[Redis] Cache save failed:", err.message);
          });
        }

        res.set("X-Cache", "MISS");
        return originalJson(data);
      };

      next();
    } catch (error) {
      // Redis failure should not stop the API
      console.warn("[Redis] Cache unavailable:", error.message);
      res.set("X-Cache", "BYPASS");
      next();
    }
  };
};
