import { Server } from "socket.io";
import { verifyToken } from "../utils/token.js";
import { env } from "../config/env.js";

let io = null;

// Attach Socket.IO to the HTTP server. Clients must pass their JWT in
// `auth.token`; each socket joins the shared "feed" room and its own user room.
export const initRealtime = (httpServer) => {
    io = new Server(httpServer, { cors: { origin: env.corsOrigin } });

    io.use((socket, next) => {
        try {
            socket.data.user = verifyToken(socket.handshake.auth?.token);
            next();
        } catch {
            next(new Error("unauthorized"));
        }
    });

    io.on("connection", (socket) => {
        socket.join("feed");
        socket.join(`user:${socket.data.user.id}`);
    });

    return io;
};

// Emit helpers are safe no-ops when realtime is not running (tests, scripts).
// Always call AFTER the DB write has committed.
export const emitEvent = (event, payload, { users = [], feed = false } = {}) => {
    if (!io) return;
    if (feed) io.to("feed").emit(event, payload);
    for (const u of new Set(users.filter(Boolean))) {
        io.to(`user:${u}`).emit(event, payload);
    }
};
