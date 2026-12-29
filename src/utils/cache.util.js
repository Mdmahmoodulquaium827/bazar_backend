
import { redis } from "../config/redis.js";

// Generate product list cache key
export const productListCacheKey = (req) => {
  const {
    category = "all",
    search = "",
    page = 1,
    limit = 16
  } = req.query;

  return `bazar:products:list:${category}:${search}:${page}:${limit}`;
};

// Generate single product cache key
export const productItemCacheKey = (req) => {
  return `bazar:products:item:${req.params.id}`;
};

// Invalidate Redis cache using SCAN and DEL
export const invalidateByPrefix = async (prefix) => {
  try {
    let cursor = "0";

    do {
      const [nextCursor, keys] = await redis.scan(
        cursor,
        "MATCH",
        `${prefix}*`,
        "COUNT",
        100
      );

      cursor = nextCursor;

      if (keys.length > 0) {
        await redis.del(...keys);
      }

    } while (cursor !== "0");

  } catch (error) {
    console.warn(
      "[Redis] Cache invalidation failed:",
      error.message
    );
  }
};
