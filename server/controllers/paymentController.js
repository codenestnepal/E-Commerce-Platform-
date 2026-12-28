const crypto = require("crypto");

let Razorpay;
try {
  Razorpay = require("razorpay");
} catch (e) {
  Razorpay = null;
}

let razorpayInstance = null;
if (Razorpay && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  try {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });
  } catch (err) {
    console.warn("[Razorpay Init Warning]", err.message);
  }
}

// Track sandbox orders created on this server when live Razorpay is not configured (dev only)
const sandboxPaymentOrders = new Map();

/**
 * Verify a Razorpay payment signature using the server-side secret.
 * The signature is computed as: sha256(order_id | payment_id) encrypted with the secret.
 * Never trust a payment as "verified" based on client-submitted data alone.
 *
 * Returns { valid: true } if signature matches, or { valid: false, message: "..." } if not.
 */
function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(String(signature), "utf8");
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Verify payment evidence submitted by the client.
 * - If Razorpay secret is configured, verify the signature cryptographically.
 * - If in production without secret, reject the verification.
 * - If in development without secret, check sandbox tracking.
 */
function verifyPaymentEvidence({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!razorpayOrderId || !razorpayPaymentId) {
    return { valid: false, message: "Payment order ID and payment ID are required." };
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (secret) {
    if (!razorpaySignature) {
      return { valid: false, message: "Payment signature is required." };
    }
    if (!verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature, secret)) {
      return { valid: false, message: "Payment signature verification failed." };
    }
    return { valid: true };
  }

  // No secret configured
  if (process.env.NODE_ENV === "production") {
    return { valid: false, message: "Payment gateway secret is not configured in production." };
  }

  // Development sandbox check - only for local dev testing
  const sandboxOrder = sandboxPaymentOrders.get(razorpayOrderId);
  if (!sandboxOrder || !sandboxOrder.verified || sandboxOrder.paymentId !== razorpayPaymentId) {
    return { valid: false, message: "Sandbox payment has not been verified." };
  }

  return { valid: true };
}

// ------------------------------------------------------------------
// GET PAYMENT CONFIG (PUBLIC KEYS & METHODS)
// ------------------------------------------------------------------
const getPaymentConfig = (req, res) => {
  return res.status(200).json({
    success: true,
    sandbox: !razorpayInstance,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
    currency: "USD",
    availableMethods: ["COD", "Razorpay", "Card"]
  });
};

// ------------------------------------------------------------------
// CREATE RAZORPAY PAYMENT ORDER
// ------------------------------------------------------------------
const createPaymentOrder = async (req, res) => {
  try {
    const { amount, currency = "USD", receipt } = req.body;
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: "Valid amount is required." });
    }

    const amountInSubunits = Math.round(numAmount * 100);

    if (razorpayInstance) {
      const order = await razorpayInstance.orders.create({
        amount: amountInSubunits,
        currency,
        receipt: receipt || `rcpt_${Date.now()}`
      });
      return res.status(200).json({ success: false, sandbox: false, order });
    }

    if (process.env.NODE_ENV === "production") {
      return res.status(503).json({
        success: false,
        message: "Online payment gateway is not configured."
      });
    }

    // Development sandbox mock order
    const mockOrder = {
      id: "order_mock_" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
      entity: "order",
      amount: amountInSubunits,
      amount_paid: 0,
      amount_due: amountInSubunits,
      currency,
      receipt: receipt || `rcpt_${Date.now()}`,
      status: "created",
      created_at: Math.floor(Date.now() / 1000)
    };

    sandboxPaymentOrders.set(mockOrder.id, {
      ...mockOrder,
      verified: false,
      paymentId: null
    });

    return res.status(200).json({
      success: true,
      sandbox: true,
      message: "Payment order initialized (sandbox mode)",
      order: mockOrder
    });
  } catch (error) {
    console.error("Create payment order error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ------------------------------------------------------------------
// VERIFY PAYMENT SIGNATURE
// ------------------------------------------------------------------
const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ success: false, message: "Payment details missing." });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (secret) {
      if (!razorpay_signature) {
        return res.status(400).json({ success: false, message: "Payment signature missing." });
      }
      if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature, secret)) {
        return res.status(400).json({ success: false, message: "Payment signature verification failed." });
      }
    } else {
      if (process.env.NODE_ENV === "production") {
        return res.status(503).json({ success: false, message: "Payment verification secret unavailable." });
      }
      // Development sandbox: mark the sandbox order as verified
      const sandboxOrder = sandboxPaymentOrders.get(razorpay_order_id);
      if (!sandboxOrder) {
        return res.status(400).json({ success: false, message: "Unknown payment order ID." });
      }
      if (sandboxOrder.verified) {
        return res.status(400).json({ success: false, message: "Duplicate payment verification detected." });
      }
      sandboxOrder.verified = true;
      sandboxOrder.paymentId = razorpay_payment_id;
      sandboxOrder.status = "paid";
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully!",
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getPaymentConfig,
  createPaymentOrder,
  verifyPayment,
  verifyPaymentEvidence
};