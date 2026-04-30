const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: { rejectUnauthorized: false },
});

// In-memory OTP store: { email: { otp, expiresAt } }
const otpStore = {};

exports.generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

exports.saveOTP = (email, otp) => {
  otpStore[email] = { otp, expiresAt: Date.now() + 2 * 60 * 1000 };
};

exports.verifyOTP = (email, otp) => {
  const record = otpStore[email];
  if (!record) return { valid: false, reason: "OTP not found" };
  if (Date.now() > record.expiresAt) { delete otpStore[email]; return { valid: false, reason: "OTP has expired" }; }
  if (record.otp !== otp) return { valid: false, reason: "Incorrect OTP" };
  delete otpStore[email];
  return { valid: true };
};

exports.sendOTPEmail = async (email, otp) => {
  await transporter.sendMail({
    from: `"SmartStorage" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your SmartStorage Verification Code",
    html: `
      <div style="font-family:'Segoe UI',sans-serif;background:#080b14;padding:40px;border-radius:16px;max-width:480px;margin:auto">
        <div style="text-align:center;margin-bottom:28px">
          <div style="font-size:40px">🗄️</div>
          <h2 style="color:#fff;margin:8px 0 4px;font-size:22px">SmartStorage</h2>
          <p style="color:#475569;font-size:13px;margin:0">Two-Step Verification</p>
        </div>
        <div style="background:#0d1117;border:1px solid #1a1f2e;border-radius:12px;padding:28px;text-align:center">
          <p style="color:#94a3b8;font-size:14px;margin:0 0 20px">Your verification code is:</p>
          <div style="background:linear-gradient(135deg,#7c3aed,#4f46e5);border-radius:12px;padding:20px;letter-spacing:12px;font-size:32px;font-weight:800;color:#fff;margin-bottom:20px">
            ${otp}
          </div>
          <p style="color:#475569;font-size:12px;margin:0">This code expires in <strong style="color:#a78bfa">2 minutes</strong></p>
        </div>
        <p style="color:#334155;font-size:12px;text-align:center;margin-top:20px">
          If you did not request this, please ignore this email.
        </p>
      </div>
    `,
  });
};
