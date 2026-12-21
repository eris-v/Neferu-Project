import mongoose from "mongoose";

const twoFactorChallengeSchema = new mongoose.Schema(
    {
        codeHash: { type: String, default: null },
        expiresAt: { type: Date, default: null },
        attempts: { type: Number, default: 0 },
        lockedUntil: { type: Date, default: null },
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: [true, "Username is required"],
            unique: true,
            trim: true,
            lowercase: true,
            minlength: 3,
            maxlength: 30,
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            trim: true,
            lowercase: true,
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            select: false,
        },

        bio: {
            type: String,
            default: "",
            maxlength: 300,
        },

        avatar: {
            type: String,
            default: "",
        },

        twoFactorEnabled: {
            type: Boolean,
            default: false,
        },

        twoFactorPending: {
            type: twoFactorChallengeSchema,
            default: () => ({}),
        },

        twoFactorLoginChallenge: {
            type: twoFactorChallengeSchema,
            default: () => ({}),
        },
    },
    {
        timestamps: true,
    }
);

const User = mongoose.model("User", userSchema);

export default User;
