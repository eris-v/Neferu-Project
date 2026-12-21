import asyncHandler from "../utils/asyncHandler.js";

import {
    listCommunities,
    createCommunity,
    getCommunityByName,
    searchCommunities,
    joinCommunity,
    leaveCommunity,
} from "../services/community.service.js";

export const list = asyncHandler(async (req, res) => {
    const communities = await listCommunities(req.user?._id);

    res.status(200).json({
        success: true,
        results: communities.length,
        data: {
            communities,
        },
    });
});

export const create = asyncHandler(async (req, res) => {
    const community = await createCommunity(
        req.user._id,
        req.body
    );

    res.status(201).json({
        success: true,
        message: "Community created successfully.",
        data: {
            community,
        },
    });
});

export const getByName = asyncHandler(async (req, res) => {
    const community = await getCommunityByName(
        req.params.name,
        req.user?._id
    );

    res.status(200).json({
        success: true,
        data: {
            community,
        },
    });
});

export const search = asyncHandler(async (req, res) => {
    const communities = await searchCommunities(
        req.query.q,
        req.user?._id
    );

    res.status(200).json({
        success: true,
        results: communities.length,
        data: {
            communities,
        },
    });
});

export const join = asyncHandler(async (req, res) => {
    const community = await joinCommunity(
        req.user._id,
        req.params.id
    );

    res.status(200).json({
        success: true,
        message: "You joined the community successfully.",
        data: {
            community,
        },
    });
});

export const leave = asyncHandler(async (req, res) => {
    const community = await leaveCommunity(
        req.user._id,
        req.params.id
    );

    res.status(200).json({
        success: true,
        message: "You left the community successfully.",
        data: {
            community,
        },
    });
});
