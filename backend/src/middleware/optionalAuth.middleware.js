import jwt from "jsonwebtoken";
import User from "../models/User.js";
import config from "../config/config.js";
import asyncHandler from "../utils/asyncHandler.js";

const optionalAuth = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return next();
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
        return next();
    }

    try {
        const decoded = jwt.verify(token, config.jwtSecret);

        if (decoded?.userId && decoded.purpose !== "2fa_challenge") {
            const user = await User.findById(decoded.userId);

            if (user) {
                req.user = user;
            }
        }
    } catch (error) {

    }

    next();
});

export default optionalAuth;
