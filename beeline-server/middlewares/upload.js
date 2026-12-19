import multer from "multer";

export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB (safe for MongoDB Atlas free tier)

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      const err = new Error("Only JPG, PNG, and WEBP images are allowed");
      err.statusCode = 400;
      return cb(err, false);
    }
    cb(null, true);
  },
});

// Verify actual file header bytes match the claimed image type
function hasValidImageSignature(buffer, mimeType) {
  if (!buffer || buffer.length < 12) return false;

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  return false;
}

// Wraps upload.single("receipt") so Multer & signature errors return clean 400 JSON
export function uploadReceiptMiddleware(req, res, next) {
  upload.single("receipt")(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        const message =
          err.code === "LIMIT_FILE_SIZE"
            ? "Receipt image must be 2 MB or smaller"
            : err.message;
        return res.status(400).json({ success: false, message });
      }
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || "Invalid file upload",
      });
    }

    if (req.file && !hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "Uploaded file is not a valid JPG, PNG, or WEBP image",
      });
    }

    next();
  });
}
