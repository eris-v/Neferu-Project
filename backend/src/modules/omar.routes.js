import authRoutes from "../routes/auth.routes.js";
import twoFactorRoutes from "../routes/twoFactor.routes.js";
import userRoutes from "../routes/user.routes.js";
import communityRoutes from "../routes/community.routes.js";

export function registerOmarRoutes(app) {
    app.use("/api/auth/2fa", twoFactorRoutes);
    app.use("/api/auth", authRoutes);
    app.use("/api/users", userRoutes);
    app.use("/api/communities", communityRoutes);
}
