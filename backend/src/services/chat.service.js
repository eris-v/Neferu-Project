import mongoose from "mongoose";
import ChatMessage from "../models/ChatMessage.js";
import ChatRoom from "../models/ChatRoom.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

async function resolveMemberIds({ memberIds = [], memberUsernames = [] }) {
    const resolved = new Set();

    for (const rawId of memberIds || []) {
        const id = String(rawId || "").trim();
        if (mongoose.isValidObjectId(id)) {
            resolved.add(id);
        }
    }

    const cleanedUsernames = (memberUsernames || [])
        .map((u) => String(u || "").trim().toLowerCase())
        .filter(Boolean);

    if (cleanedUsernames.length > 0) {
        const users = await User.find({
            username: { $in: cleanedUsernames },
        })
            .select("_id username")
            .lean();

        const foundSet = new Set(users.map((u) => u.username));
        const missing = cleanedUsernames.filter((u) => !foundSet.has(u));
        if (missing.length > 0) {
            throw new ApiError(
                404,
                `User(s) not found: ${missing.join(", ")}`
            );
        }

        for (const u of users) {
            resolved.add(String(u._id));
        }
    }

    return [...resolved];
}

export const chatService = {
    async listRooms(userId) {
        return ChatRoom.find({ members: userId })
            .populate("members", "username avatar")
            .populate("createdBy", "username avatar")
            .sort({ updatedAt: -1 })
            .lean();
    },

    async createRoom(
        userId,
        {
            name = "",
            memberIds = [],
            memberUsernames = [],
            communityId = null,
            isGroup: requestedGroup = false,
        }
    ) {
        const extraIds = await resolveMemberIds({ memberIds, memberUsernames });
        const uniqueMemberStrings = [...new Set([String(userId), ...extraIds])];
        const uniqueMembers = uniqueMemberStrings.map(
            (id) => new mongoose.Types.ObjectId(id)
        );

        if (uniqueMembers.length < 2 && !communityId) {
            throw new ApiError(
                400,
                "Please select at least one other user to start a chat."
            );
        }

        const trimmedName = String(name || "").trim();
        const isGroup =
            Boolean(requestedGroup) ||
            uniqueMembers.length > 2 ||
            Boolean(trimmedName);

        if (!isGroup && !communityId) {
            const existing = await ChatRoom.findOne({
                isGroup: false,
                communityId: null,
                members: { $all: uniqueMembers, $size: 2 },
            })
                .populate("members", "username avatar")
                .populate("createdBy", "username avatar")
                .lean();
            if (existing) return existing;
        }

        const created = await ChatRoom.create({
            name: trimmedName,
            isGroup,
            communityId:
                communityId && mongoose.isValidObjectId(communityId)
                    ? communityId
                    : null,
            members: uniqueMembers,
            createdBy: userId,
        });

        return ChatRoom.findById(created._id)
            .populate("members", "username avatar")
            .populate("createdBy", "username avatar")
            .lean();
    },

    async assertMember(userId, roomId) {
        if (!mongoose.isValidObjectId(roomId)) {
            throw new ApiError(400, "Invalid room id.");
        }
        const room = await ChatRoom.findOne({
            _id: roomId,
            members: userId,
        }).lean();
        if (!room) {
            throw new ApiError(403, "You are not a member of this chat room.");
        }
        return room;
    },

    async addMembers(userId, roomId, { memberIds = [], memberUsernames = [] }) {
        const room = await this.assertMember(userId, roomId);
        if (!room.isGroup) {
            throw new ApiError(
                400,
                "Members can only be added to group chats."
            );
        }

        const extraIds = await resolveMemberIds({ memberIds, memberUsernames });
        if (extraIds.length === 0) {
            throw new ApiError(400, "Specify at least one user to add.");
        }

        const merged = [
            ...new Set([
                ...room.members.map((m) => String(m)),
                ...extraIds,
            ]),
        ].map((id) => new mongoose.Types.ObjectId(id));

        return ChatRoom.findByIdAndUpdate(
            roomId,
            { $set: { members: merged, updatedAt: new Date() } },
            { new: true }
        )
            .populate("members", "username avatar")
            .populate("createdBy", "username avatar")
            .lean();
    },

    async leaveRoom(userId, roomId) {
        const room = await this.assertMember(userId, roomId);
        if (!room.isGroup) {
            throw new ApiError(400, "You cannot leave a direct message.");
        }

        const remaining = room.members.filter(
            (m) => String(m) !== String(userId)
        );

        if (remaining.length === 0) {
            await ChatMessage.deleteMany({ roomId });
            await ChatRoom.findByIdAndDelete(roomId);
            return null;
        }

        return ChatRoom.findByIdAndUpdate(
            roomId,
            { $set: { members: remaining, updatedAt: new Date() } },
            { new: true }
        )
            .populate("members", "username avatar")
            .populate("createdBy", "username avatar")
            .lean();
    },

    async listMessages(userId, roomId, { limit = 80 } = {}) {
        await this.assertMember(userId, roomId);
        const safeLimit = Math.min(Math.max(Number(limit) || 80, 1), 200);

        return ChatMessage.find({ roomId })
            .populate("senderId", "username avatar")
            .sort({ createdAt: 1 })
            .limit(safeLimit)
            .lean();
    },

    async sendMessage(userId, roomId, body) {
        await this.assertMember(userId, roomId);
        const trimmed = String(body || "").trim();
        if (!trimmed) {
            throw new ApiError(400, "Message body is required.");
        }

        const message = await ChatMessage.create({
            roomId,
            senderId: userId,
            body: trimmed,
        });

        await ChatRoom.findByIdAndUpdate(roomId, { updatedAt: new Date() });

        return ChatMessage.findById(message._id)
            .populate("senderId", "username avatar")
            .lean();
    },
};
