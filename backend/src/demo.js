import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { randomUUID } from "node:crypto";

console.log("Starting temporary demo database. The first run downloads MongoDB.");
const db = await MongoMemoryReplSet.create({
    binary: { version: "7.0.14" },
    replSet: { count: 1, args: process.platform === "win32" ? [] : ["--nounixsocket"] },
});
process.env.MONGODB_URI = db.getUri("demo");
process.env.JWT_SECRET = randomUUID();
process.env.PORT = "5000";
process.env.CLIENT_URL = "http://localhost:5000";
process.env.NODE_ENV = "demo";
await import("./seed.js");
await import("./server.js");
