import express from "express";
import { castVote, getMyVote } from "../controllers/vote.controller.js";
import protect from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/:postId", protect, castVote);

router.get("/:postId", protect, getMyVote);

export default router;
