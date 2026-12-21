import express from "express";
import protect from "../middleware/auth.middleware.js";
import {
    removeCommentAsModerator,
    removePostAsModerator,
} from "../controllers/moderation.controller.js";

const router = express.Router();

router.delete("/posts/:postId", protect, removePostAsModerator);
router.delete("/comments/:commentId", protect, removeCommentAsModerator);

export default router;
