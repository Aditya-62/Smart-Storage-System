const jwt = require("jsonwebtoken");
const SECRET = "mysecret";

module.exports = (req, res, next) => {
  const raw = req.headers.authorization;

  if (!raw) return res.status(401).json({ error: "No token" });

  const token = raw.startsWith("Bearer ") ? raw.slice(7) : raw;

  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded; // { email }
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};