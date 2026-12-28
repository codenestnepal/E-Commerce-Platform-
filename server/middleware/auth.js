const {
  verifyToken,
  extractBearerToken,
  isDbConnected,
  isValidObjectId
} = require("../config/security");
const User = require("../model/User");

async function resolveAuthenticatedUser(decoded) {
  const userId = decoded && (decoded.id || decoded._id);
  if (isDbConnected() && User && isValidObjectId(userId)) {
    const dbUser = await User.findById(userId).select("-password").lean();
    if (dbUser) return dbUser;
  }
  return decoded;
}

async function ensureAuthenticated(req, res, next) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return res.status(401).json({ success: false, message: "Access denied. Authentication token required." });
  }

  try {
    const decoded = verifyToken(token);
    const user = await resolveAuthenticatedUser(decoded);
    if (user && user.status === "suspended") {
      return res.status(403).json({ success: false, message: "Account is suspended." });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired authorization token." });
  }
};

async function optionalAuth(req, res, next) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return next();
  }

  try {
    const decoded = verifyToken(token);
    const user = await resolveAuthenticatedUser(decoded);
    if (user && user.status !== "suspended") {
      req.user = user;
    }
  } catch (error) {
    // Non-blocking for optional authentication
  }
  next();
}

module.exports = { ensureAuthenticated, optionalAuth };
module.exports.ensureAuthenticated = ensureAuthenticated;
module.exports.optionalAuth = optionalAuth;