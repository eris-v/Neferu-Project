import Community from "../models/Community.js";
import Membership from "../models/Membership.js";

const getSafeCommunity = async (community, userId = null) => {
    const [memberCount, membership] = await Promise.all([
        Membership.countDocuments({ community: community._id }),
        userId
            ? Membership.exists({ user: userId, community: community._id })
            : Promise.resolve(null),
    ]);

    return {
        id: community._id,
        name: community.name,
        description: community.description,
        creator: community.creator,
        memberCount,
        isJoined: Boolean(membership),
        createdAt: community.createdAt,
    };
};

export const listCommunities = async (userId = null) => {
    const communities = await Community.find()
        .limit(50)
        .sort({ name: 1 });

    return Promise.all(
        communities.map((community) => getSafeCommunity(community, userId))
    );
};

export const createCommunity = async (userId, data) => {
    const { name, description } = data;

    if (!name || !name.trim()) {
        const error = new Error("Community name is required.");
        error.statusCode = 400;
        throw error;
    }

    const normalizedName = name.trim().toLowerCase();

    if (normalizedName.length < 3 || normalizedName.length > 30) {
        const error = new Error(
            "Community name must be between 3 and 30 characters."
        );
        error.statusCode = 400;
        throw error;
    }

    if (description && description.length > 500) {
        const error = new Error(
            "Community description cannot exceed 500 characters."
        );
        error.statusCode = 400;
        throw error;
    }

    const existingCommunity = await Community.findOne({
        name: normalizedName,
    });

    if (existingCommunity) {
        const error = new Error("This community name is already taken.");
        error.statusCode = 409;
        throw error;
    }

    let community;

    try {
        community = await Community.create({
            name: normalizedName,
            description: description || "",
            creator: userId,
        });
    } catch (err) {

        if (err.code === 11000) {
            const error = new Error("This community name is already taken.");
            error.statusCode = 409;
            throw error;
        }

        throw err;
    }

    try {
        await Membership.create({
            user: userId,
            community: community._id,
        });
    } catch (err) {

        await Community.findByIdAndDelete(community._id);

        throw err;
    }

    return getSafeCommunity(community, userId);
};

export const getCommunityByName = async (name, userId = null) => {
    const community = await Community.findOne({
        name: name.toLowerCase(),
    });

    if (!community) {
        const error = new Error("Community not found.");
        error.statusCode = 404;
        throw error;
    }

    return getSafeCommunity(community, userId);
};

export const searchCommunities = async (query, userId = null) => {
    if (!query || !query.trim()) {
        const error = new Error("Search query is required.");
        error.statusCode = 400;
        throw error;
    }

    const communities = await Community.find({
        name: {
            $regex: query.trim(),
            $options: "i",
        },
    })
        .limit(20)
        .sort({ name: 1 });

    return Promise.all(
        communities.map((community) => getSafeCommunity(community, userId))
    );
};

export const joinCommunity = async (userId, communityId) => {
    const community = await Community.findById(communityId);

    if (!community) {
        const error = new Error("Community not found.");
        error.statusCode = 404;
        throw error;
    }

    try {
        await Membership.create({
            user: userId,
            community: communityId,
        });
    } catch (err) {
        if (err.code === 11000) {
            const error = new Error("You are already a member.");
            error.statusCode = 409;
            throw error;
        }

        throw err;
    }

    return getSafeCommunity(community, userId);
};

export const leaveCommunity = async (userId, communityId) => {
    const community = await Community.findById(communityId);

    if (!community) {
        const error = new Error("Community not found.");
        error.statusCode = 404;
        throw error;
    }

    const membership = await Membership.findOneAndDelete({
        user: userId,
        community: communityId,
    });

    if (!membership) {
        const error = new Error("You are not a member of this community.");
        error.statusCode = 404;
        throw error;
    }

    return getSafeCommunity(community, userId);
};
