const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { ensureAuthenticated } = require("../middleware/auth");

const router = express.Router();

const ALLOWED_MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif"
};
const ALLOWED_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const MAX_BYTES = 5 * 1024 * 1024;

const uploadDir = path.join(__dirname, "../../frontend/Images/uploads");
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (e) {
  // Ignore directory creation failure when running read-only
}

let multer;
let upload = null;
try {
  multer = require("multer");
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = ALLOWED_MIME_TO_EXT[file.mimetype] || ".jpg";
      const randomHex = crypto.randomBytes(8).toString("hex");
      cb(null, `${Date.now()}_${randomHex}${ext}`);
    }
  });

  upload = multer({
    storage,
    limits: { fileSize: MAX_BYTES },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname || "").toLowerCase();
      if (!ALLOWED_MIME_TO_EXT[file.mimetype] || (ext && !ALLOWED_EXTS.has(ext))) {
        return cb(new Error("Only JPEG, PNG, WEBP, and GIF image files are allowed."));
      }
      cb(null, true);
    }
  });
} catch (e) {
  upload = null;
}

router.post("/", ensureAuthenticated, (req, res) => {
  if (upload && upload.single) {
    return upload.single("image")(req, res, (err) => {
      if (err) {
        return res.status(400).json({ success: false, message: err.message });
      }
      if (!req.file) {
        if (req.body && req.body.imageBase64) {
          return handleBase64(req, res);
        }
        return res.status(400).json({ success: false, message: "No image file uploaded." });
      }
      return res.status(200).json({
        success: true,
        message: "Image uploaded successfully",
        url: `/Images/uploads/${req.file.filename}`,
        filename: req.file.filename
      });
    });
  }

  return handleBase64(req, res);
});

function handleBase64(req, res) {
  const { imageBase64 } = req.body || {};
  if (!imageBase64 || typeof imageBase64 !== "string") {
    return res.status(400).json({ success: false, message: "No image data provided." });
  }

  const match = imageBase64.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return res.status(400).json({
      success: false,
      message: "Invalid image format. Only base64 JPEG, PNG, WEBP, or GIF images are allowed."
    });
  }

  try {
    const ext = ALLOWED_MIME_TO_EXT[match[1]] || ".jpg";
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length === 0 || buffer.length > MAX_BYTES) {
      return res.status(400).json({ success: false, message: "Image size must be between 1 byte and 5MB." });
    }
    const fname = `${Date.now()}_${crypto.randomBytes(8).toString("hex")}${ext}`;
    const targetFile = path.join(uploadDir, fname);
    fs.writeFileSync(targetFile, buffer);
    return res.status(200).json({
      success: true,
      message: "Image saved successfully",
      url: `/Images/uploads/${fname}`,
      filename: fname
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: "Failed to save image." });
  }
}

module.exports = router;
