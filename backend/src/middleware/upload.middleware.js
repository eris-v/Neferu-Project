import path from "path";
import multer from "multer";
import UploadedImage from "../models/UploadedImage.js";

const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
]);

const MIME_TO_EXT = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
};

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        const error = new Error(
            "Only JPEG, PNG, GIF, and WEBP images are allowed."
        );
        error.statusCode = 400;
        return cb(error, false);
    }
    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
    },
});

const createSingleUpload = (fieldName) => (req, res, next) => {
    upload.single(fieldName)(req, res, async (err) => {
        if (err) {
            if (err instanceof multer.MulterError) {
                const error = new Error(
                    err.code === "LIMIT_FILE_SIZE"
                        ? "Image file cannot exceed 5MB."
                        : err.message
                );
                error.statusCode = 400;
                return next(error);
            }
            return next(err);
        }

        if (!req.file) return next();

        try {
            const rawExt = path.extname(req.file.originalname).toLowerCase();
            const ext = rawExt || MIME_TO_EXT[req.file.mimetype] || ".jpg";
            const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;

            await UploadedImage.create({
                filename,
                contentType: req.file.mimetype,
                data: req.file.buffer,
                size: req.file.size,
            });

            req.file.filename = filename;
            return next();
        } catch (dbErr) {
            return next(dbErr);
        }
    });
};

export const uploadSingleImage = createSingleUpload("image");
export const uploadSingleAvatar = createSingleUpload("avatar");

export default uploadSingleImage;
