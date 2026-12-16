const Newsletter = require("../model/newsletter.js");
const { isDbConnected } = require("../config/security");

const memorySubscribers = new Set();

exports.subscribe = async (req, res) => {
  try {
    const rawEmail = req.body && req.body.email;
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "A valid email address is required"
      });
    }

    if (isDbConnected()) {
      const existingEmail = await Newsletter.findOne({ email });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: "Email already subscribed"
        });
      }

      const newSubscriber = await Newsletter.create({ email });
      return res.status(201).json({
        success: true,
        message: "Successfully subscribed to the newsletter",
        data: newSubscriber
      });
    }

    if (memorySubscribers.has(email)) {
      return res.status(400).json({
        success: false,
        message: "Email already subscribed"
      });
    }
    memorySubscribers.add(email);
    return res.status(201).json({
      success: true,
      message: "Successfully subscribed to the newsletter",
      data: { email }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
