const {
  ADMIN_ROLES,
  verifyToken,
  extractBearerToken,
  isDbConnected,
  isValidObjectId
} = require("../config/security");
const { findMemoryUserById } = require("../config/demoStore");

let User;
try {
  User = require("../model/User");
} catch (e) {
  User = null;
}

const adminAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      // Only allow anonymous admin access in explicit non-production dev mode
      if (process.env.NODE_ENV !== "production" && process.env.ALLOW_ANONYMOUS_ADMIN === "true") {
        req.user = { id: "usr_admin_001", role: "Super Admin", email: "admin@nile.com", FName: "Platform", LName: "Admin" };
        return next();
      }
      return res.status(401).json({
        success: false,
        message: "Access denied. Administrator authorization token required."
      });
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      return res.status(401).json({ success: false, message: "Invalid or expired authorization token." });
    }

    const userId = decoded.id || decoded._id;
    let user = null;

    if (isDbConnected() && User && isValidObjectId(userId)) {
      user = await User.findById(userId).select("-password").lean();
    }

    if (!user && userId) {
      const mem = findMemoryUserById(userId);
      if (mem) {
        const { password, ...safeMem } = mem;
        user = safeMem;
      }
    }

    const effectiveUser = user || decoded;
    if (!effectiveUser) {
      return res.status(401).json({ success: false, message: "User account not found." });
    }

    if (effectiveUser.status === "suspended") {
      return res.status(403).json({ success: false, message: "Administrator account is suspended." });
    }

    if (!ADMIN_ROLES.includes(effectiveUser.role)) {
      return res.status(403).json({
        success: false,
        message: "Access restricted. Only platform administrators can access this portal."
      });
    }

    req.user = effectiveUser;
    next();
  } catch (error) {
    console.error("Admin Auth Error:", error);
    return res.status(500).json({ success: false, message: "Authentication validation failed." });
  }
};

module.exports = adminAuth;
