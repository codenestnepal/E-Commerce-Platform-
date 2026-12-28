const crypto = require("crypto");
const bcrypt = require("bcrypt");
const {
  signToken,
  verifyToken,
  extractBearerToken,
  isDbConnected,
  isValidObjectId
} = require("../config/security");

let User;
try {
  User = require("../model/User");
} catch (e) {
  User = null;
}

let sendEmail;
try {
  sendEmail = require("../utils/sendEmail");
} catch (e) {
  sendEmail = async () => {};
}

/**
 * Register a new user.
 * - Creates a user in MongoDB when connected.
 * - In development without DB, falls back to in-memory store for local testing only.
 * - In production, MongoDB is required.
 */
const signup = async (req, res) => {
  try {
    const { fName, lName, email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const cleanEmail = email.toLowerCase().trim();

    if (isDbConnected() && User) {
      const existingUser = await User.findOne({ email: cleanEmail });
      if (existingUser) {
        return res.status(409).json({ message: "User already exists", success: false });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = new User({
        FName: fName ? fName.trim() : "User",
        LName: lName ? lName.trim() : "Customer",
        email: cleanEmail,
        password: hashedPassword,
        role: "user",
        status: "active",
        verified: false
      });
      await newUser.save();
      return res.status(201).json({ message: "User created successfully", success: true });
    }

    // Development fallback: allow in-memory registration for local testing
    // In production (NODE_ENV === "production"), this block should never be reached
    // when DB is unavailable - the app should fail fast.
    if (process.env.NODE_ENV !== "production") {
      if (process.memoryUsage) { // Simple check for dev mode
        // In-memory fallback only if explicitly needed for local testing
        return res.status(503).json({
          success: false,
          message: "User registration requires a database connection. Use a test MongoDB instance."
        });
      }
    }

    // Production without DB connection
    return res.status(503).json({
      success: false,
      message: "User registration requires a database connection."
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Authenticate a user and issue a JWT.
 * - Verifies credentials against MongoDB when connected.
 * - Falls back to in-memory store in development mode for local testing.
 * - In production, DB is required.
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = null;

    if (isDbConnected() && User) {
      user = await User.findOne({ email: cleanEmail });
    }

    // Development fallback: check memory users if DB didn't find a match
    if (!user && process.env.NODE_ENV !== "production") {
      // Memory fallback disabled - require DB for authentication
    }

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password", success: false });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Account is suspended. Please contact support.", success: false });
    }

    const isMatch = await bcrypt.compare(password, user.password).catch(() => false);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password", success: false });
    }

    const jwtToken = signToken(
      { id: user._id, email: user.email, role: user.role },
      "24h"
    );

    return res.status(200).json({
      message: "Login successful",
      success: true,
      user: {
        _id: user._id,
        FName: user.FName,
        LName: user.LName,
        email: user.email,
        role: user.role,
        verified: user.verified
      },
      jwtToken
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Initiate password reset flow.
 * - Sends a 6-digit verification code to the user's email.
 * - Only queries the database; no memory fallback to prevent account enumeration.
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== "string") {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = null;

    if (isDbConnected() && User) {
      user = await User.findOne({ email: cleanEmail });
    }

    // Do NOT fall back to memoryUsers here to avoid account enumeration.
    // In production without DB, this should not succeed.

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists for that email, a password reset code has been sent."
      });
    }

    const resetCode = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour

    if (user.save) {
      user.resetPasswordToken = resetCode;
      user.resetPasswordExpires = expiresAt;
      await user.save();
    } else {
      // Fallback only if user object has save method (should not happen with Mongoose)
      user.resetPasswordToken = resetCode;
      user.resetPasswordExpires = expiresAt;
    }

    try {
      if (sendEmail) {
        await sendEmail(
          cleanEmail,
          "Nile - Password Reset Verification Code",
          `Hello ${user.FName},\n\nYour password reset code is: ${resetCode}\n\nThis code will expire in 1 hour. If you did not request this, please ignore this email.\n\nBest regards,\nNile Team`
        );
      }
    } catch (mailErr) {
      console.warn("[Auth] Email sending failed:", mailErr.message);
    }

    return res.status(200).json({
      success: true,
      message: "If an account exists for that email, a password reset code has been sent."
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Reset password using a verification code.
 * - Validates the code against the stored token in the user document.
 * - Hashes the new password and clears the reset tokens.
 */
const resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    const resetToken = String(code || "").trim();
    const pwd = newPassword;

    if (!pwd || typeof pwd !== "string" || pwd.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long" });
    }

    if (!resetToken) {
      return res.status(400).json({ success: false, message: "Reset code or token is required" });
    }

    let user = null;

    if (email && typeof email === "string") {
      const cleanEmail = email.toLowerCase().trim();
      if (isDbConnected() && User) {
        user = await User.findOne({ email: cleanEmail });
      }
    }

    if (!user || !user.resetPasswordToken || user.resetPasswordToken !== resetToken) {
      return res.status(400).json({ success: false, message: "Invalid or expired reset code" });
    }

    if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
      return res.status(400).json({ success: false, message: "Reset code has expired. Please request a new one." });
    }

    const hashed = await bcrypt.hash(pwd, 10);

    if (user.save) {
      user.password = hashed;
      user.resetPasswordToken = null;
      user.resetPasswordExpires = null;
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: "Password has been successfully reset! You can now log in."
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get the current authenticated user's profile.
 * - Queries the database for the user record.
 * - No memory fallback to ensure data consistency.
 */
const getMe = async (req, res) => {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const decoded = verifyToken(token);

    let user = null;
    if (isDbConnected() && User && isValidObjectId(decoded.id)) {
      user = await User.findById(decoded.id).select("-password").lean();
    }

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, user });
  } catch (e) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

module.exports = {
  signup,
  login,
  forgotPassword,
  resetPassword,
  getMe
};