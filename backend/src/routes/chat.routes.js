import express from "express";
import {
    addRoomMembers,
    createRoom,
    leaveRoom,
    listMessages,
    listRooms,
    sendMessage,
} from "../controllers/chat.controller.js";
import protect from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/rooms", protect, listRooms);
router.post("/rooms", protect, createRoom);
router.post("/rooms/:roomId/members", protect, addRoomMembers);
router.delete("/rooms/:roomId/leave", protect, leaveRoom);
router.get("/rooms/:roomId/messages", protect, listMessages);
router.post("/rooms/:roomId/messages", protect, sendMessage);

export default router;
