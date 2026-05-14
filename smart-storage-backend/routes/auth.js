const express = require("express");
const router = express.Router();
const multer = require("multer");
const jwt = require("jsonwebtoken");
const passport = require("../config/passport");
const { signup, sendSignupOTP, login, verifyLoginOTP, getProfile, updateProfile, setVaultPin, verifyVaultPin } = require("../controllers/authController");
const { analyzeUser } = require("../middleware/detectThreat");
const auth = require("../middleware/auth");

const SECRET = "mysecret";
const upload = multer({ limits: { fileSize: 5 * 1024 * 1024 } });

// Email/password auth
router.post("/signup-otp", analyzeUser, sendSignupOTP);
router.post("/signup", signup);
router.post("/login", login);
router.post("/verify-otp", verifyLoginOTP);

// Google OAuth
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

router.get("/google/callback",
  passport.authenticate("google", { failureRedirect: `${process.env.FRONTEND_URL}?error=google_failed` }),
  (req, res) => {
    const token = jwt.sign({ email: req.user.email }, SECRET);
    res.redirect(`${process.env.FRONTEND_URL}?token=${token}`);
  }
);

// Profile
router.get("/profile", auth, getProfile);
router.put("/profile", auth, upload.single("profilePic"), updateProfile);
router.post("/vault-pin/set", auth, setVaultPin);
router.post("/vault-pin/verify", auth, verifyVaultPin);

module.exports = router;
