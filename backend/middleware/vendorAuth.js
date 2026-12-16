const {
  VENDOR_ROLES,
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

const vendorAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return res.status(401).json({ success: false, message: "Access denied. No authorization token provided." });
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

    if (!user) {
      return res.status(404).json({ success: false, message: "User account not found." });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ success: false, message: "Account is suspended." });
    }

    if (!VENDOR_ROLES.includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access restricted. Only verified vendors or administrators can access this portal."
      });
    }

    req.user = user;
    req.vendorId = user._id;
    next();
  } catch (error) {
    console.error("Vendor Auth Error:", error);
    return res.status(500).json({ success: false, message: "Authentication validation failed." });
  }
};

module.exports = vendorAuth;
