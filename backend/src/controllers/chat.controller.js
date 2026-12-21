import asyncHandler from "../utils/asyncHandler.js";
import { chatService } from "../services/chat.service.js";

function notifyRoomMembers(io, room, eventName = "chat:room-updated") {
    if (!io || !room?.members) return;
    for (const member of room.members) {
        const memberId = typeof member === "object" ? member._id : member;
        io.to(`user:${String(memberId)}`).emit(eventName, room);
    }
}

export const listRooms = asyncHandler(async (req, res) => {
    const rooms = await chatService.listRooms(req.user._id);
    res.status(200).json({
        success: true,
        data: { rooms },
    });
});

export const createRoom = asyncHandler(async (req, res) => {
    const room = await chatService.createRoom(req.user._id, req.body || {});
    notifyRoomMembers(req.app.get("io"), room, "chat:room-updated");
    res.status(201).json({
        success: true,
        data: { room },
    });
});

export const addRoomMembers = asyncHandler(async (req, res) => {
    const room = await chatService.addMembers(
        req.user._id,
        req.params.roomId,
        req.body || {}
    );
    notifyRoomMembers(req.app.get("io"), room, "chat:room-updated");
    res.status(200).json({
        success: true,
        data: { room },
    });
});

export const leaveRoom = asyncHandler(async (req, res) => {
    const room = await chatService.leaveRoom(req.user._id, req.params.roomId);
    if (room) {
        notifyRoomMembers(req.app.get("io"), room, "chat:room-updated");
    }
    res.status(200).json({
        success: true,
        message: "Left chat room.",
        data: { room },
    });
});

export const listMessages = asyncHandler(async (req, res) => {
    const messages = await chatService.listMessages(
        req.user._id,
        req.params.roomId,
        req.query
    );
    res.status(200).json({
        success: true,
        data: { messages },
    });
});

export const sendMessage = asyncHandler(async (req, res) => {
    const message = await chatService.sendMessage(
        req.user._id,
        req.params.roomId,
        req.body?.body
    );
    req.app
        .get("io")
        ?.to(`room:${req.params.roomId}`)
        .emit("chat:message", message);

    res.status(201).json({
        success: true,
        data: { message },
    });
});
