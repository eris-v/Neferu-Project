import jwt from "jsonwebtoken";
import User from "../models/User.js";
import config from "../config/config.js";
import asyncHandler from "../utils/asyncHandler.js";

const protect = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        const error = new Error("Authentication required. Please log in.");
        error.statusCode = 401;
        throw error;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
        const error = new Error("Invalid authentication token.");
        error.statusCode = 401;
        throw error;
    }

    let decoded;

    try {
        decoded = jwt.verify(token, config.jwtSecret);
    } catch (err) {
        const error = new Error(
            err.name === "TokenExpiredError"
                ? "Your session has expired. Please log in again."
                : "Invalid authentication token."
        );

        error.statusCode = 401;
        throw error;
    }

    if (!decoded?.userId || decoded.purpose === "2fa_challenge") {
        const error = new Error("Invalid authentication token.");
        error.statusCode = 401;
        throw error;
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
        const error = new Error("User account no longer exists.");
        error.statusCode = 401;
        throw error;
    }

    req.user = user;

    next();
});

export default protect;
