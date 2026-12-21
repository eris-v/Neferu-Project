import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import Community from "../models/Community.js";
import Vote from "../models/Vote.js";
import ApiError from "../utils/ApiError.js";

export async function moderatorDeletePost(moderatorUserId, postId) {
    const post = await Post.findById(postId);
    if (!post) throw new ApiError(404, "Post not found.");

    const community = await Community.findById(post.community);
    const isCreator = Boolean(
        community && String(community.creator) === String(moderatorUserId)
    );
    if (!isCreator) {
        throw new ApiError(
            403,
            "Only the community creator can moderate posts here."
        );
    }

    await Promise.all([
        Post.findByIdAndDelete(postId),
        Comment.deleteMany({ post: postId }),
        Vote.deleteMany({ post: postId }),
    ]);

    return {
        postId: post._id,
        message: "Post removed by community moderator.",
    };
}

export async function moderatorDeleteComment(moderatorUserId, commentId) {
    const comment = await Comment.findById(commentId);
    if (!comment) throw new ApiError(404, "Comment not found.");

    const post = await Post.findById(comment.post);
    const community = post ? await Community.findById(post.community) : null;
    const isCreator = Boolean(
        community && String(community.creator) === String(moderatorUserId)
    );
    if (!isCreator) {
        throw new ApiError(
            403,
            "Only the community creator can moderate comments here."
        );
    }

    const allPostComments = await Comment.find({ post: comment.post }).select(
        "_id parentComment"
    );

    const idsToDelete = new Set([String(comment._id)]);
    let added = true;
    while (added) {
        added = false;
        for (const c of allPostComments) {
            const cId = String(c._id);
            const pId = c.parentComment ? String(c.parentComment) : null;
            if (pId && idsToDelete.has(pId) && !idsToDelete.has(cId)) {
                idsToDelete.add(cId);
                added = true;
            }
        }
    }

    const deleteList = Array.from(idsToDelete);
    await Comment.deleteMany({ _id: { $in: deleteList } });

    if (post) {
        const remainingCount = await Comment.countDocuments({ post: post._id });
        await Post.findByIdAndUpdate(post._id, {
            $set: { commentCount: remainingCount },
        });
    }

    return {
        commentId: comment._id,
        deletedCount: deleteList.length,
        message: "Comment removed by community moderator.",
    };
}
