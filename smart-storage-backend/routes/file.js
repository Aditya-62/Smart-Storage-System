const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");

// Blocked extensions
const blockedExt = [".zip", ".rar", ".7z", ".tar", ".gz", ".exe", ".bat", ".sh", ".msi"];

const upload = multer({
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    // Chunk uploads have no extension — allow them
    if (!ext) return cb(null, true);
    if (blockedExt.includes(ext)) {
      return cb(new Error(`❌ ${ext} files allowed nahi hain`));
    }
    cb(null, true);
  }
});

const auth = require("../middleware/auth");
const { analyzeFile } = require("../middleware/detectThreat");
const { uploadFile, getFiles, downloadFile, uploadChunk, finalizeUpload, toggleHidden } = require("../controllers/fileController");

// Multer error handler
const handleUpload = (field) => (req, res, next) => {
  upload.single(field)(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
};

router.post("/upload", auth, handleUpload("file"), analyzeFile, uploadFile);
router.get("/list", auth, getFiles);
router.get("/download", auth, downloadFile);
router.patch("/toggle-hidden", auth, toggleHidden);
router.post("/upload-chunk", auth, handleUpload("chunk"), uploadChunk);
router.post("/finalize", auth, finalizeUpload);

module.exports = router;
