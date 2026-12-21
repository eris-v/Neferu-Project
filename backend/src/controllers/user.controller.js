import asyncHandler from "../utils/asyncHandler.js";

import {
    getUserProfile,
    updateUserProfile,
    searchUsers,
} from "../services/user.service.js";

export const getProfile = asyncHandler(async (req, res) => {
    const result = await getUserProfile(req.params.username, req.user?._id);

    res.status(200).json({
        success: true,
        data: result,
    });
});

export const updateProfile = asyncHandler(async (req, res) => {
    const uploadedAvatarUrl = req.file
        ? `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`
        : undefined;

    const updates = {
        ...req.body,
        ...(uploadedAvatarUrl ? { avatar: uploadedAvatarUrl } : {}),
    };

    const user = await updateUserProfile(req.user._id, updates);

    res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        data: {
            user,
        },
    });
});

export const search = asyncHandler(async (req, res) => {
    const users = await searchUsers(req.query.q);

    res.status(200).json({
        success: true,
        results: users.length,
        data: {
            users,
        },
    });
});
