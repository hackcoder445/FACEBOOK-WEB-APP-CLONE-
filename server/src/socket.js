import { Server } from "socket.io";

let io = null;

export function initSocket(httpServer, clientOrigin) {
  io = new Server(httpServer, {
    cors: {
      origin: clientOrigin,
      credentials: true
    }
  });

  io.on("connection", (socket) => {
    socket.on("disconnect", () => {});
  });

  return io;
}

export function emitPostLiked(payload) {
  if (!io) {
    return;
  }
  io.emit("post_liked", payload);
}

export function emitPostCreated(payload) {
  if (!io) {
    return;
  }
  io.emit("post_created", payload);
}

export function emitPostUnliked(payload) {
  if (!io) {
    return;
  }
  io.emit("post_unliked", payload);
}
