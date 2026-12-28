const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  FName: {
    type: String,
    required: true,
    trim: true,
  },
  LName: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ["user", "admin", "vendor", "Super Admin", "Manager", "Support"],
    default: "user",
  },
  status: {
    type: String,
    enum: ["active", "suspended"],
    default: "active",
  },
  verified: {
    type: Boolean,
    default: false,
  },
  resetPasswordToken: {
    type: String,
    default: null,
  },
  resetPasswordExpires: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);