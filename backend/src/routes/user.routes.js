import express from "express";

import {
    getProfile,
    updateProfile,
    search,
} from "../controllers/user.controller.js";

import protect from "../middleware/auth.middleware.js";
import optionalAuth from "../middleware/optionalAuth.middleware.js";
import { uploadSingleAvatar } from "../middleware/upload.middleware.js";

const router = express.Router();

router.get("/search", search);

router.put("/me", protect, uploadSingleAvatar, updateProfile);

router.get("/:username", optionalAuth, getProfile);

export default router;
