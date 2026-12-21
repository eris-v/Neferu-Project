import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { generateToken, getSafeUser } from "../services/auth.service.js";
import {
    clearChallengeRecord,
    createChallengeRecord,
    generateSixDigitCode,
    sendTwoFactorEmail,
    verifyChallengeRecord,
} from "../services/twoFactor.service.js";

export const beginSetup = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (!user) throw new ApiError(404, "User not found.");

    const code = generateSixDigitCode();
    user.twoFactorPending = createChallengeRecord(code);
    await user.save();

    const delivery = await sendTwoFactorEmail({
        to: user.email,
        code,
        purpose: "setup",
    });

    res.status(200).json({
        success: true,
        message:
            delivery.deliveredVia === "dev"
                ? "Setup verification code generated (dev mode)."
                : "Setup verification code sent to your email.",
        data: {
            deliveredVia: delivery.deliveredVia,
            ...(delivery.devCode ? { devCode: delivery.devCode } : {}),
        },
    });
});

export const confirmSetup = asyncHandler(async (req, res) => {
    const { code } = req.body || {};
    const user = await User.findById(req.user._id);
    if (!user) throw new ApiError(404, "User not found.");

    const check = verifyChallengeRecord(user.twoFactorPending, code);
    if (!check.ok) {
        await user.save();
        throw new ApiError(400, check.reason);
    }

    user.twoFactorEnabled = true;
    user.twoFactorPending = clearChallengeRecord();
    await user.save();

    res.status(200).json({
        success: true,
        message: "Two-factor authentication enabled.",
        data: {
            twoFactorEnabled: true,
            user: getSafeUser(user),
        },
    });
});

export const disableTwoFactor = asyncHandler(async (req, res) => {
    const { password } = req.body || {};
    if (!password) throw new ApiError(400, "Current password is required.");

    const user = await User.findById(req.user._id).select("+password");
    if (!user) throw new ApiError(404, "User not found.");

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new ApiError(401, "Invalid password.");

    user.twoFactorEnabled = false;
    user.twoFactorPending = clearChallengeRecord();
    user.twoFactorLoginChallenge = clearChallengeRecord();
    await user.save();

    res.status(200).json({
        success: true,
        message: "Two-factor authentication disabled.",
        data: {
            twoFactorEnabled: false,
            user: getSafeUser(user),
        },
    });
});

export const verifyLoginCode = asyncHandler(async (req, res) => {
    const { challengeToken, code } = req.body || {};
    if (!challengeToken || !code) {
        throw new ApiError(
            400,
            "Challenge token and verification code are required."
        );
    }

    let payload;
    try {
        payload = jwt.verify(challengeToken, config.jwtSecret);
    } catch {
        throw new ApiError(
            401,
            "Verification challenge expired. Please sign in again."
        );
    }

    if (payload?.purpose !== "2fa_challenge" || !payload?.userId) {
        throw new ApiError(401, "Invalid verification challenge.");
    }

    const user = await User.findById(payload.userId);
    if (!user) throw new ApiError(404, "User not found.");

    const check = verifyChallengeRecord(user.twoFactorLoginChallenge, code);
    if (!check.ok) {
        await user.save();
        throw new ApiError(400, check.reason);
    }

    user.twoFactorLoginChallenge = clearChallengeRecord();
    await user.save();

    const token = generateToken(user._id);

    res.status(200).json({
        success: true,
        message: "Logged in successfully.",
        data: {
            user: getSafeUser(user),
            token,
        },
    });
});
