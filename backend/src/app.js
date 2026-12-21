import path from "path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import config from "./config/config.js";
import errorHandler from "./middleware/error.middleware.js";

import { registerOmarRoutes } from "./modules/omar.routes.js";
import { registerAliRoutes } from "./modules/ali.routes.js";
import { registerHagarRoutes } from "./modules/hagar.routes.js";

const app = express();

app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
    })
);

app.use(
    cors({
        origin: config.clientUrl,
        credentials: true,
    })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/uploads", express.static(path.resolve("uploads")));

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Neferu API is running!",
    });
});

registerOmarRoutes(app);
registerAliRoutes(app);
registerHagarRoutes(app);

app.use(errorHandler);

export default app;
