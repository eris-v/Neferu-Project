import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import Post from "../src/models/Post.js";
import Vote from "../src/models/Vote.js";
import { voteOnPost } from "../src/services/vote.service.js";
import { summarizePost } from "../src/services/post.service.js";

test("Concurrent vote toggles and OpenRouter request format", async t => {
    const db = await MongoMemoryReplSet.create({
        binary: { version: "7.0.14" },
        replSet: { count: 1, args: process.platform === "win32" ? [] : ["--nounixsocket"] },
    });
    t.after(async () => { await mongoose.disconnect(); await db.stop(); });
    await mongoose.connect(db.getUri("test"));
    await Vote.init();
    const user = new mongoose.Types.ObjectId();
    const post = await Post.create({
        title: "Study plan", content: "Read the lecture.", author: user,
        community: new mongoose.Types.ObjectId()
    });
    const vote = value => voteOnPost(user, post._id, value);
    assert.equal((await vote(1)).score, 1);
    assert.equal((await vote(-1)).score, -1);
    assert.equal((await vote(-1)).score, 0);
    await Promise.all(Array.from({ length: 8 }, () => vote(1)));
    assert.equal(await Vote.countDocuments(), 0);
    assert.equal((await Post.findById(post._id)).score, 0);
    await Promise.all(Array.from({ length: 5 }, () => vote(1)));
    assert.equal(await Vote.countDocuments(), 1);
    assert.equal((await Post.findById(post._id)).score, 1);

    process.env.OPENROUTER_API_KEY = "";
    await assert.rejects(summarizePost(post._id), { statusCode: 503 });
    process.env.OPENROUTER_API_KEY = "test";
    process.env.OPENROUTER_MODEL = "openrouter/free";
    t.mock.method(globalThis, "fetch", async (url, options) => {
        assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
        assert.equal(options.headers.Authorization, "Bearer test");
        assert.equal(JSON.parse(options.body).model, "openrouter/free");
        return Response.json({ choices: [{ message: { content: "Test summary" } }] });
    });
    const result = await summarizePost(post._id);
    assert.equal(result.summary, "Test summary");
    assert.equal(result.provider, "openrouter");
});
