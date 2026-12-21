import asyncHandler from "../utils/asyncHandler.js";
import {
    moderatorDeleteComment,
    moderatorDeletePost,
} from "../services/moderation.service.js";

export const removePostAsModerator = asyncHandler(async (req, res) => {
    const result = await moderatorDeletePost(req.user._id, req.params.postId);
    res.status(200).json({
        success: true,
        message: result.message,
        data: { postId: result.postId },
    });
});

export const removeCommentAsModerator = asyncHandler(async (req, res) => {
    const result = await moderatorDeleteComment(
        req.user._id,
        req.params.commentId
    );
    res.status(200).json({
        success: true,
        message: result.message,
        data: {
            commentId: result.commentId,
            deletedCount: result.deletedCount,
        },
    });
});
