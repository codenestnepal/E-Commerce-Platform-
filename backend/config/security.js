const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

// Admin roles that have full administrative access
const ADMIN_ROLES = ["admin", "Super Admin", "Manager"];

// Vendor roles that have vendor-specific access
const VENDOR_ROLES = ["vendor", "admin", "Super Admin", "Manager"];

// JWT_SECRET must be explicitly set via environment variable.
// In production, this is a fatal error if missing. In development, you must
// set JWT_SECRET in your .env file - never use a hardcoded fallback.
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim()) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("FATAL: JWT_SECRET environment variable must be set in production.");
  }
  // Development fallback - must be configured via .env, not hardcoded.
  // If still not set, throw to force configuration.
  throw new Error("JWT_SECRET must be set in .env for development mode as well.");
}

function signToken(payload, expiresIn = "24h") {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

function extractBearerToken(authHeader) {
  if (!authHeader || typeof authHeader !== "string") return null;
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    return token || null;
  }
  return authHeader.trim() || null;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isDbConnected() {
  return Boolean(mongoose && mongoose.connection && mongoose.connection.readyState === 1);
}

function isValidObjectId(id) {
  return Boolean(id && mongoose && mongoose.Types && mongoose.Types.ObjectId.isValid(id));
}

function isAdminRole(role) {
  return ADMIN_ROLES.includes(role);
}

module.exports = {
  ADMIN_ROLES,
  VENDOR_ROLES,
  getJwtSecret,
  signToken,
  verifyToken,
  extractBearerToken,
  escapeRegex,
  isDbConnected,
  isValidObjectId,
  isAdminRole
};