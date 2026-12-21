import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
    {
        roomId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ChatRoom",
            required: true,
            index: true,
        },
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        body: {
            type: String,
            required: true,
            trim: true,
            maxlength: 4000,
        },
    },
    { timestamps: true }
);

chatMessageSchema.index({ roomId: 1, createdAt: 1 });

const ChatMessage =
    mongoose.models.ChatMessage ||
    mongoose.model("ChatMessage", chatMessageSchema);

export default ChatMessage;
