import express from "express";
import rateLimit from "express-rate-limit";
import {
    beginSetup,
    confirmSetup,
    disableTwoFactor,
    verifyLoginCode,
} from "../controllers/twoFactor.controller.js";
import protect from "../middleware/auth.middleware.js";

const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many verification requests. Please try again later.",
    },
});

const router = express.Router();

router.post("/setup", protect, otpLimiter, beginSetup);
router.post("/confirm-setup", protect, otpLimiter, confirmSetup);
router.post("/disable", protect, otpLimiter, disableTwoFactor);
router.post("/verify", otpLimiter, verifyLoginCode);

export default router;
