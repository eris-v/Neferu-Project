import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import config from "../config/config.js";
import { twoFactorService } from "./twoFactor.service.js";

export const generateToken = (userId) => {
    if (!config.jwtSecret) {
        throw new Error("JWT_SECRET is missing from environment configuration.");
    }

    return jwt.sign(
        { userId: String(userId) },
        config.jwtSecret,
        { expiresIn: "7d" }
    );
};

export const generateTwoFactorChallengeToken = (userId) => {
    if (!config.jwtSecret) {
        throw new Error("JWT_SECRET is missing from environment configuration.");
    }

    return jwt.sign(
        { userId: String(userId), purpose: "2fa_challenge" },
        config.jwtSecret,
        { expiresIn: "10m" }
    );
};

export const getSafeUser = (user) => ({
    id: user._id,
    username: user.username,
    email: user.email,
    bio: user.bio,
    avatar: user.avatar,
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    createdAt: user.createdAt,
});

export const registerUser = async ({ username, email, password }) => {
    if (!username || !email || !password) {
        const error = new Error("Username, email, and password are required.");
        error.statusCode = 400;
        throw error;
    }

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedUsername.length < 3 || normalizedUsername.length > 30) {
        const error = new Error("Username must be between 3 and 30 characters.");
        error.statusCode = 400;
        throw error;
    }

    if (password.length < 8) {
        const error = new Error("Password must be at least 8 characters.");
        error.statusCode = 400;
        throw error;
    }

    const existingUser = await User.findOne({
        $or: [
            { username: normalizedUsername },
            { email: normalizedEmail },
        ],
    });

    if (existingUser) {
        const error = new Error("Username or email is already registered.");
        error.statusCode = 409;
        throw error;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
        username: normalizedUsername,
        email: normalizedEmail,
        password: hashedPassword,
    });

    return getSafeUser(user);
};

export const loginUser = async ({ email, password }) => {
    if (!email || !password) {
        const error = new Error("Email and password are required.");
        error.statusCode = 400;
        throw error;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
        email: normalizedEmail,
    }).select("+password");

    if (!user) {
        const error = new Error("Invalid email or password.");
        error.statusCode = 401;
        throw error;
    }

    const isPasswordCorrect = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordCorrect) {
        const error = new Error("Invalid email or password.");
        error.statusCode = 401;
        throw error;
    }

    if (user.twoFactorEnabled) {
        const code = twoFactorService.generateSixDigitCode();
        user.twoFactorLoginChallenge = twoFactorService.createChallengeRecord(code);
        await user.save();

        const delivery = await twoFactorService.sendTwoFactorEmail({
            to: user.email,
            code,
            purpose: "login",
        });

        return {
            requiresTwoFactor: true,
            challengeToken: generateTwoFactorChallengeToken(user._id),
            message:
                delivery.deliveredVia === "dev"
                    ? "Verification code generated (dev mode)."
                    : "Verification code sent to your email.",
            ...(delivery.devCode ? { devCode: delivery.devCode } : {}),
        };
    }

    const token = generateToken(user._id);

    return {
        requiresTwoFactor: false,
        user: getSafeUser(user),
        token,
    };
};
