import postRoutes from "../routes/post.routes.js";
import voteRoutes from "../routes/vote.routes.js";

export function registerAliRoutes(app) {
    app.use("/api/posts", postRoutes);
    app.use("/api/votes", voteRoutes);
}
