import express from "express";

import {
    create,
    getById,
    update,
    remove,
    getCommunityFeed,
    getHome,
    summarize,
} from "../controllers/post.controller.js";

import protect from "../middleware/auth.middleware.js";
import optionalAuth from "../middleware/optionalAuth.middleware.js";
import uploadSingleImage from "../middleware/upload.middleware.js";

const router = express.Router();

router.get("/feed", optionalAuth, getHome);

router.get("/community/:communityId", optionalAuth, getCommunityFeed);

router.post("/", protect, uploadSingleImage, create);

router.post("/:id/summarize", protect, summarize);

router.get("/:id", optionalAuth, getById);

router.put("/:id", protect, uploadSingleImage, update);

router.delete("/:id", protect, remove);

export default router;
