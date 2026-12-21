import { createServer } from "node:http";
import app from "./app.js";
import connectDB from "./config/db.js";
import config from "./config/config.js";
import { attachChatSocket } from "./modules/hagar.socket.js";

const server = createServer(app);
attachChatSocket(server, app);

const startServer = async () => {
    try {
        if (!config.jwtSecret) throw new Error("Set JWT_SECRET before starting.");
        await connectDB();
        const { default: Vote } = await import("./models/Vote.js");
        const info = await Vote.db.db.admin().command({ hello: 1 });
        if (!info.setName && info.msg !== "isdbgrid") throw new Error("Use MongoDB Atlas or a replica set for voting.");
        await Vote.init();

        server.listen(Number(config.port), config.nodeEnv === "demo" ? "127.0.0.1" : "0.0.0.0", () => {
            console.log(`Neferu server running on port ${config.port}`);
            if (config.nodeEnv === "demo") console.log("Open http://localhost:5000");
            console.log(`Environment: ${config.nodeEnv}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
