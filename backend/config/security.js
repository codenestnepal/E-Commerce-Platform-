const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const ADMIN_ROLES = ["admin", "Super Admin", "Manager"];
const VENDOR_ROLES = ["vendor", "admin", "Super Admin", "Manager"];

// Single dev fallback per process so all middleware & controllers agree.
// In production, JWT_SECRET must be explicitly configured.
const DEV_FALLBACK_SECRET = "nile_dev_jwt_secret_change_in_production";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim()) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("FATAL: JWT_SECRET environment variable must be set in production.");
  }
  return DEV_FALLBACK_SECRET;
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
