import commentRoutes from "../routes/comment.routes.js";
import moderationRoutes from "../routes/moderation.routes.js";
import chatRoutes from "../routes/chat.routes.js";

export function registerHagarRoutes(app) {
    app.use("/api/comments", commentRoutes);
    app.use("/api/moderation", moderationRoutes);
    app.use("/api/chat", chatRoutes);
}
