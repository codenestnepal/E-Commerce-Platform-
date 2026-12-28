const Coupon = require("../model/Coupon");

const validateCoupon = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code || typeof code !== "string") {
      return res.status(400).json({ success: false, message: "Coupon code is required" });
    }

    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanCode) {
      return res.status(400).json({ success: false, message: "Invalid coupon code format" });
    }

    const dbCoupon = await Coupon.findOne({ code: cleanCode, active: true }).lean();
    if (dbCoupon) {
      return res.status(200).json({
        success: true,
        coupon: {
          code: dbCoupon.code,
          discount: dbCoupon.discount
        }
      });
    }

    return res.status(400).json({ success: false, message: "Invalid or expired coupon code." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { validateCoupon };