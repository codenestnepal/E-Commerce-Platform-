const crypto = require("crypto");
const bcrypt = require("bcrypt");
const {
  signToken,
  verifyToken,
  extractBearerToken,
  isDbConnected,
  isValidObjectId
} = require("../config/security");
const { memoryUsers, findMemoryUserById } = require("../config/demoStore");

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

    if (memoryUsers.has(cleanEmail)) {
      return res.status(409).json({ message: "User already exists", success: false });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const mockUser = {
      _id: "usr_" + Date.now(),
      FName: fName ? fName.trim() : "User",
      LName: lName ? lName.trim() : "Customer",
      email: cleanEmail,
      password: hashedPassword,
      role: "user",
      status: "active",
      verified: false
    };
    memoryUsers.set(cleanEmail, mockUser);
    return res.status(201).json({ message: "User created successfully", success: true });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};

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

    if (!user && memoryUsers.has(cleanEmail)) {
      user = memoryUsers.get(cleanEmail);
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
      jwtToken,
      email: user.email,
      role: user.role,
      verified: user.verified
    });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};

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
    if (!user && memoryUsers.has(cleanEmail)) {
      user = memoryUsers.get(cleanEmail);
    }

    // Do not enumerate accounts or expose reset codes in production responses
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
      user.resetPasswordToken = resetCode;
      user.resetPasswordExpires = expiresAt;
      memoryUsers.set(cleanEmail, user);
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

    const responseBody = {
      success: true,
      message: "If an account exists for that email, a password reset code has been sent.",
      expiresAt
    };

    // Only expose code in explicit local dev/demo testing when opted in
    if (process.env.NODE_ENV !== "production" && process.env.EXPOSE_DEV_RESET_CODE === "true") {
      responseBody.devResetCode = resetCode;
    }

    return res.status(200).json(responseBody);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { email, code, token, newPassword } = req.body;
    const resetToken = String(code || token || "").trim();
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
      if (!user && memoryUsers.has(cleanEmail)) {
        user = memoryUsers.get(cleanEmail);
      }
    } else {
      if (isDbConnected() && User) {
        user = await User.findOne({
          resetPasswordToken: resetToken,
          resetPasswordExpires: { $gt: new Date() }
        });
      }
      if (!user) {
        for (const u of memoryUsers.values()) {
          if (
            u.resetPasswordToken === resetToken &&
            u.resetPasswordExpires &&
            new Date(u.resetPasswordExpires) > new Date()
          ) {
            user = u;
            break;
          }
        }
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
    } else {
      user.password = hashed;
      user.resetPasswordToken = null;
      user.resetPasswordExpires = null;
      memoryUsers.set(user.email, user);
    }

    return res.status(200).json({
      success: true,
      message: "Password has been successfully reset! You can now log in."
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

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
    if (!user && decoded.id) {
      const mem = findMemoryUserById(decoded.id);
      if (mem) {
        const { password, resetPasswordToken, resetPasswordExpires, ...safeUser } = mem;
        user = safeUser;
      }
    }
    if (!user && decoded.email && memoryUsers.has(decoded.email)) {
      const mem = memoryUsers.get(decoded.email);
      const { password, resetPasswordToken, resetPasswordExpires, ...safeUser } = mem;
      user = safeUser;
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
