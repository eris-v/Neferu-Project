import asyncHandler from "../utils/asyncHandler.js";
import {
    registerUser,
    loginUser,
    getSafeUser,
} from "../services/auth.service.js";

export const register = asyncHandler(async (req, res) => {
    const user = await registerUser(req.body);

    res.status(201).json({
        success: true,
        message: "Account created successfully.",
        data: {
            user,
        },
    });
});

export const login = asyncHandler(async (req, res) => {
    const result = await loginUser(req.body);

    res.status(200).json({
        success: true,
        message: result.requiresTwoFactor
            ? result.message
            : "Logged in successfully.",
        data: result,
    });
});

export const getMe = asyncHandler(async (req, res) => {
    res.status(200).json({
        success: true,
        data: {
            user: getSafeUser(req.user),
        },
    });
});
