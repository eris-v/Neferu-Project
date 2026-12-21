import Vote from "../models/Vote.js";
import Post from "../models/Post.js";

export const voteOnPost = async (userId, postId, rawValue) => {
    const value = Number(rawValue);

    if (value !== 1 && value !== -1) {
        const error = new Error("Vote value must be 1 (upvote) or -1 (downvote).");
        error.statusCode = 400;
        throw error;
    }

    // Lock this post first. MongoDB retries conflicting transactions.
    return Post.db.transaction(async session => {
        const post = await Post.findByIdAndUpdate(postId,
            { $currentDate: { updatedAt: true } }, { session, timestamps: false });
        if (!post) throw Object.assign(new Error("Post not found."), { statusCode: 404 });

        const filter = { user: userId, post: postId };
        const previous = await Vote.findOne(filter).session(session);
        const old = previous?.value ?? 0;
        // Clicking the selected arrow again removes the vote.
        const next = old === value ? 0 : value;
        if (next === 0) await Vote.deleteOne(filter, { session });
        else await Vote.updateOne(filter, { $set: { value: next } }, { upsert: true, session });

        post.upvotes += Number(next === 1) - Number(old === 1);
        post.downvotes += Number(next === -1) - Number(old === -1);
        post.score = post.upvotes - post.downvotes;
        await post.save({ session });
        return { postId, upvotes: post.upvotes, downvotes: post.downvotes, score: post.score, userVote: next };
    });
};

export const getUserVoteForPost = async (userId, postId) => {
    const vote = await Vote.findOne({
        user: userId,
        post: postId,
    }).select("value");

    return vote ? vote.value : 0;
};
