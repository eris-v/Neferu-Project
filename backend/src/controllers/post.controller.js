import asyncHandler from "../utils/asyncHandler.js";

import {
    createPost,
    getPostById,
    updatePost,
    deletePost,
    getCommunityPosts,
    getHomeFeed,
    summarizePost,
} from "../services/post.service.js";

const getUploadedImageUrl = (req) => {
    if (!req.file) return undefined;
    return `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
};

export const create = asyncHandler(async (req, res) => {
    const uploadedImageUrl = getUploadedImageUrl(req);
    const body = {
        ...req.body,
        ...(uploadedImageUrl ? { image: uploadedImageUrl } : {}),
    };

    const post = await createPost(req.user._id, body);

    res.status(201).json({
        success: true,
        message: "Post created successfully.",
        data: {
            post,
        },
    });
});

export const getById = asyncHandler(async (req, res) => {
    const post = await getPostById(req.params.id, req.user?._id);

    res.status(200).json({
        success: true,
        data: {
            post,
        },
    });
});

export const update = asyncHandler(async (req, res) => {
    const uploadedImageUrl = getUploadedImageUrl(req);
    const body = {
        ...req.body,
        ...(uploadedImageUrl ? { image: uploadedImageUrl } : {}),
    };

    const post = await updatePost(req.user._id, req.params.id, body);

    res.status(200).json({
        success: true,
        message: "Post updated successfully.",
        data: {
            post,
        },
    });
});

export const remove = asyncHandler(async (req, res) => {
    const result = await deletePost(req.user._id, req.params.id);

    res.status(200).json({
        success: true,
        message: result.message,
        data: {
            postId: result.id,
        },
    });
});

export const getCommunityFeed = asyncHandler(async (req, res) => {
    const result = await getCommunityPosts(
        req.params.communityId,
        req.user?._id,
        req.query
    );

    res.status(200).json({
        success: true,
        data: result,
    });
});

export const getHome = asyncHandler(async (req, res) => {
    const result = await getHomeFeed(req.user?._id, req.query);

    res.status(200).json({
        success: true,
        data: result,
    });
});

export const summarize = asyncHandler(async (req, res) => {
    const result = await summarizePost(req.params.id);

    res.status(200).json({
        success: true,
        data: result,
    });
});
