import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
  databaseUrl:
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5432/facebook_clone",
  jwtSecret: process.env.JWT_SECRET || "dev-only-secret",
  redisUrl: process.env.REDIS_URL || "",
  useMemoryDb:
    String(process.env.USE_MEMORY_DB || "").toLowerCase() === "true"
};
