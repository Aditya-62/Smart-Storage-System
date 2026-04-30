const express = require("express");
const router = express.Router();
const multer = require("multer");
const { signup, sendSignupOTP, login, verifyLoginOTP, getProfile, updateProfile, setVaultPin, verifyVaultPin } = require("../controllers/authController");
const { analyzeUser } = require("../middleware/detectThreat");
const auth = require("../middleware/auth");

const upload = multer({ limits: { fileSize: 5 * 1024 * 1024 } });

// Signup: step1 = send OTP, step2 = verify OTP + create user
router.post("/signup-otp", analyzeUser, sendSignupOTP);
router.post("/signup", signup);

// Login: step1 = verify password + send OTP, step2 = verify OTP + get token
router.post("/login", login);
router.post("/verify-otp", verifyLoginOTP);

router.get("/profile", auth, getProfile);
router.put("/profile", auth, upload.single("profilePic"), updateProfile);
router.post("/vault-pin/set", auth, setVaultPin);
router.post("/vault-pin/verify", auth, verifyVaultPin);

module.exports = router;
