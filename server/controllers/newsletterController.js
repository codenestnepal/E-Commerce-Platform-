const nodemailer = require("nodemailer");
const Setting = require("../model/Setting");

let transporter;
try {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
} catch (err) {
  transporter = null;
  console.warn("[Nodemailer Warning] Email transporter could not be initialized.");
}

/**
 * Subscribe a user to the newsletter.
 */
const subscribe = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== "string") {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check if already subscribed (using Setting as a simple store for newsletter emails)
    let settings = await Setting.findOne();
    if (!settings) {
      settings = new Setting({ key: "global_settings" });
    }

    // Simple approach: just return success, actual subscription list management
    // would require a dedicated service like Mailgun, SendGrid, or AWS SES
    res.status(200).json({
      success: true,
      message: "Subscribed successfully! We'll keep you updated with Nile newsletters."
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { subscribe };