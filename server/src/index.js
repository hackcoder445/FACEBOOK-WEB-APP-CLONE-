import http from "http";
import cors from "cors";
import express from "express";
import { config } from "./config.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import postRoutes from "./routes/posts.js";
import { initSocket } from "./socket.js";
import { closeRedis } from "./redis.js";

const app = express();

app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "facebook-clone-server" });
});

app.use("/api", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);

const server = http.createServer(app);
initSocket(server, config.clientOrigin);

server.listen(config.port, () => {
  console.log(`API + WebSocket listening on http://localhost:${config.port}`);
});

process.on("SIGINT", async () => {
  await closeRedis();
  server.close(() => process.exit(0));
});

process.on("SIGTERM", async () => {
  await closeRedis();
  server.close(() => process.exit(0));
});
