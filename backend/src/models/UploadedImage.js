import mongoose from "mongoose";

const uploadedImageSchema = new mongoose.Schema(
    {
        filename: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        contentType: {
            type: String,
            required: true,
        },
        data: {
            type: Buffer,
            required: true,
        },
        size: {
            type: Number,
            required: true,
        },
    },
    { timestamps: true }
);

const UploadedImage =
    mongoose.models.UploadedImage ||
    mongoose.model("UploadedImage", uploadedImageSchema);

export default UploadedImage;
