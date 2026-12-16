const express = require("express");
const router = express.Router();
const { isDbConnected } = require("../config/security");
const { memoryCoupons } = require("../config/demoStore");

let Coupon;
try {
  Coupon = require("../model/Coupon");
} catch (e) {
  Coupon = null;
}

// Public endpoint for storefront cart/checkout coupon validation
router.post("/validate", async (req, res) => {
  try {
    const rawCode = req.body && req.body.code;
    if (!rawCode || typeof rawCode !== "string") {
      return res.status(400).json({ success: false, message: "Coupon code is required." });
    }

    const code = rawCode.trim().toUpperCase().replace(/\s+/g, "");
    let coupon = null;

    if (isDbConnected() && Coupon) {
      coupon = await Coupon.findOne({ code, active: true }).lean();
    }
    if (!coupon) {
      coupon = memoryCoupons.find((c) => c.code === code && c.active) || null;
    }

    if (!coupon) {
      return res.status(404).json({ success: false, message: "Invalid or expired coupon code." });
    }

    return res.status(200).json({
      success: true,
      coupon: {
        code: coupon.code,
        discount: coupon.discount
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to validate coupon." });
  }
});

module.exports = router;
