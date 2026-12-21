import express from "express";
import {
    getByPost,
    create,
    update,
    remove,
} from "../controllers/comment.controller.js";
import protect from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/post/:postId", protect, getByPost);

router.post("/post/:postId", protect, create);

router.put("/:id", protect, update);

router.delete("/:id", protect, remove);

export default router;
