import { createServer } from "node:http";
import app from "./app.js";
import connectDB from "./config/db.js";
import config from "./config/config.js";
import { attachChatSocket } from "./modules/hagar.socket.js";

const server = createServer(app);
attachChatSocket(server, app);

const startServer = async () => {
    try {
        await connectDB();

        server.listen(config.port, () => {
            console.log(`Neferu server running on port ${config.port}`);
            console.log(`Environment: ${config.nodeEnv}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
