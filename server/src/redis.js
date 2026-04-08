import Redis from "ioredis";
import { config } from "./config.js";

let redis = null;

if (config.redisUrl) {
  redis = new Redis(config.redisUrl, {
    maxRetriesPerRequest: 1
  });

  redis.on("error", (error) => {
    console.error("Redis connection error:", error.message);
  });
}

export async function getCachedLikeCount(postId) {
  if (!redis) {
    return null;
  }

  const cached = await redis.get(`post:${postId}:likes`);
  if (cached === null) {
    return null;
  }

  return Number(cached);
}

export async function setCachedLikeCount(postId, count) {
  if (!redis) {
    return;
  }
  await redis.set(`post:${postId}:likes`, String(count), "EX", 60);
}

export async function closeRedis() {
  if (redis) {
    await redis.quit();
  }
}
