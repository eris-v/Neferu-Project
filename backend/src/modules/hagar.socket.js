import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import { chatService } from "../services/chat.service.js";

function parseCookieToken(cookieHeader = "") {
    const match = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
}

export function attachChatSocket(httpServer, app) {
    const io = new Server(httpServer, {
        cors: {
            origin: config.clientUrl,
            credentials: true,
        },
    });

    app.set("io", io);

    io.use((socket, next) => {
        const bearer =
            socket.handshake.auth?.token ||
            socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");
        const token =
            bearer || parseCookieToken(socket.handshake.headers.cookie);

        if (!token) {
            return next(new Error("Authentication required."));
        }

        try {
            const decoded = jwt.verify(token, config.jwtSecret);
            const userId = decoded?.userId || decoded?.id;
            if (!userId || decoded.purpose === "2fa_challenge") {
                return next(new Error("Invalid session token."));
            }
            socket.user = { id: String(userId) };
            next();
        } catch {
            next(new Error("Session expired."));
        }
    });

    io.on("connection", (socket) => {
        socket.join(`user:${socket.user.id}`);

        socket.on("chat:join", async (roomId, acknowledge) => {
            try {
                await chatService.assertMember(socket.user.id, roomId);
                socket.join(`room:${roomId}`);
                acknowledge?.({ success: true });
            } catch (err) {
                acknowledge?.({
                    success: false,
                    message: err.message || "Unable to join room.",
                });
            }
        });

        socket.on("chat:send", async ({ roomId, body }, acknowledge) => {
            try {
                const message = await chatService.sendMessage(
                    socket.user.id,
                    roomId,
                    body
                );
                io.to(`room:${roomId}`).emit("chat:message", message);
                acknowledge?.({ success: true, message });
            } catch (err) {
                acknowledge?.({
                    success: false,
                    message: err.message || "Unable to send message.",
                });
            }
        });
    });

    return io;
}
