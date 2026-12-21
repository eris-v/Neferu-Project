import mongoose from "mongoose";

const chatRoomSchema = new mongoose.Schema(
    {
        name: { type: String, trim: true, maxlength: 80, default: "" },
        isGroup: { type: Boolean, default: false },
        communityId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Community",
            default: null,
            index: true,
        },
        members: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true,
            },
        ],
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    { timestamps: true }
);

chatRoomSchema.index({ members: 1, updatedAt: -1 });

const ChatRoom =
    mongoose.models.ChatRoom || mongoose.model("ChatRoom", chatRoomSchema);

export default ChatRoom;
