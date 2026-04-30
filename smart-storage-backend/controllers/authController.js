const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { dynamoDB, s3 } = require("../config/aws");
const { PutCommand, GetCommand, UpdateCommand } = require("@aws-sdk/lib-dynamodb");
const { PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { v4: uuidv4 } = require("uuid");
const { generateOTP, saveOTP, verifyOTP, sendOTPEmail } = require("../services/otpService");

const SECRET = "mysecret";

// Login — Step 1: verify password, send OTP
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
    const user = await dynamoDB.send(new GetCommand({ TableName: "Users", Key: { email } }));
    if (!user.Item) return res.status(400).json({ error: "User not found" });
    const valid = await bcrypt.compare(password, user.Item.password);
    if (!valid) return res.status(400).json({ error: "Incorrect password" });
    const otp = generateOTP();
    saveOTP(email, otp);
    try {
      await sendOTPEmail(email, otp);
    } catch (err) {
      console.error("Email send error:", err.message);
      return res.status(500).json({ error: "Failed to send OTP email: " + err.message });
    }
    res.json({ otpSent: true, message: "OTP sent successfully" });
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ error: err.message });
  }
};

// Login — Step 2: verify OTP, return token
exports.verifyLoginOTP = async (req, res) => {
  const { email, otp } = req.body;
  const result = verifyOTP(email, otp);
  if (!result.valid) return res.status(400).json({ error: result.reason });
  const token = jwt.sign({ email }, SECRET);
  res.json({ token });
};

// Signup — Step 1: validate + send OTP
exports.sendSignupOTP = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
    const existing = await dynamoDB.send(new GetCommand({ TableName: "Users", Key: { email } }));
    if (existing.Item) return res.status(400).json({ error: "Email is already registered" });
    const otp = generateOTP();
    saveOTP(email, otp);
    try {
      await sendOTPEmail(email, otp);
    } catch (err) {
      console.error("Email send error:", err.message);
      return res.status(500).json({ error: "Failed to send OTP email: " + err.message });
    }
    res.json({ otpSent: true, message: "OTP sent successfully" });
  } catch (err) {
    console.error("sendSignupOTP error:", err.message);
    res.status(500).json({ error: err.message });
  }
};

// Signup — Step 2: verify OTP + create user
exports.signup = async (req, res) => {
  try {
    const { email, password, otp } = req.body;
    const result = verifyOTP(email, otp);
    if (!result.valid) return res.status(400).json({ error: result.reason });
    const hashed = await bcrypt.hash(password, 10);
    await dynamoDB.send(new PutCommand({
      TableName: "Users",
      Item: { email, password: hashed, createdAt: new Date().toISOString() }
    }));
    res.json({ message: "User created" });
  } catch (err) {
    console.error("Signup error:", err.message);
    res.status(500).json({ error: err.message });
  }
};

// Set Vault PIN
exports.setVaultPin = async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin || pin.length < 4) return res.status(400).json({ error: "PIN must be at least 4 characters" });
    const hashed = await bcrypt.hash(pin, 10);
    await dynamoDB.send(new UpdateCommand({
      TableName: "Users",
      Key: { email: req.user.email },
      UpdateExpression: "SET vaultPin = :p",
      ExpressionAttributeValues: { ":p": hashed }
    }));
    res.json({ message: "PIN set successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Verify Vault PIN
exports.verifyVaultPin = async (req, res) => {
  try {
    const { pin } = req.body;
    const user = await dynamoDB.send(new GetCommand({ TableName: "Users", Key: { email: req.user.email } }));
    if (!user.Item?.vaultPin) return res.status(400).json({ error: "PIN_NOT_SET" });
    const valid = await bcrypt.compare(pin, user.Item.vaultPin);
    if (!valid) return res.status(400).json({ error: "Incorrect PIN" });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
exports.getProfile = async (req, res) => {
  try {
    const user = await dynamoDB.send(new GetCommand({
      TableName: "Users",
      Key: { email: req.user.email }
    }));
    if (!user.Item) return res.status(404).json({ error: "User not found" });
    const { password, vaultPin, ...profile } = user.Item;

    // Generate presigned URL from S3 key
    if (profile.profilePicKey) {
      profile.profilePic = await getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: process.env.S3_BUCKET_NAME, Key: profile.profilePicKey }),
        { expiresIn: 3600 }
      );
    }

    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update Profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, bio, location } = req.body;
    const email = req.user.email;

    const updateExpr = [];
    const exprValues = {};
    const exprNames = {};

    if (req.file) {
      const key = `profile-pics/${uuidv4()}-${req.file.originalname}`;
      await s3.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET_NAME,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      }));
      updateExpr.push("profilePicKey = :picKey");
      exprValues[":picKey"] = key;
    }

    if (name !== undefined)     { updateExpr.push("#name = :name");  exprValues[":name"] = name.trim();     exprNames["#name"] = "name"; }
    if (phone !== undefined)    { updateExpr.push("phone = :phone"); exprValues[":phone"] = phone.trim(); }
    if (bio !== undefined)      { updateExpr.push("bio = :bio");     exprValues[":bio"] = bio.trim(); }
    if (location !== undefined) { updateExpr.push("#loc = :loc");   exprValues[":loc"] = location.trim(); exprNames["#loc"] = "location"; }

    if (!updateExpr.length) return res.status(400).json({ error: "Nothing to update" });

    await dynamoDB.send(new UpdateCommand({
      TableName: "Users",
      Key: { email },
      UpdateExpression: "SET " + updateExpr.join(", "),
      ExpressionAttributeValues: exprValues,
      ...(Object.keys(exprNames).length && { ExpressionAttributeNames: exprNames }),
    }));

    res.json({ message: "Profile updated successfully ✅" });
  } catch (err) {
    console.error("Profile update error:", err);
    res.status(500).json({ error: err.message });
  }
};