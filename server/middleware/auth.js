const jwt = require("jsonwebtoken");

function readToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

function requireAuth(req, res, next) {
  try {
    const token = readToken(req);
    req.auth = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Please log in again." });
  }
}

function requireOwner(req, res, next) {
  requireAuth(req, res, () => {
    if (req.auth.role !== "OWNER") {
      return res.status(403).json({ message: "Owner access required." });
    }
    next();
  });
}

module.exports = { requireAuth, requireOwner };
