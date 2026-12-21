import express from "express";

import {
    list,
    create,
    getByName,
    search,
    join,
    leave,
} from "../controllers/community.controller.js";

import protect from "../middleware/auth.middleware.js";
import optionalAuth from "../middleware/optionalAuth.middleware.js";

const router = express.Router();

router.get("/", optionalAuth, list);

router.get("/search", optionalAuth, search);

router.post("/", protect, create);

router.get("/:name", optionalAuth, getByName);

router.post("/:id/join", protect, join);

router.delete("/:id/leave", protect, leave);

export default router;
