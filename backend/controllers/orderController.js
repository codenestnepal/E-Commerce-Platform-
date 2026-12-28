const crypto = require("crypto");
const {
  isDbConnected,
  isValidObjectId,
  isAdminRole,
  escapeRegex
} = require("../config/security");
const { defaultCatalog } = require("../config/demoStore");
const { verifyPaymentEvidence } = require("./paymentController");

let Order, Product, Coupon;
try { Order = require("../model/Order"); } catch (e) {}
try { Product = require("../model/product"); } catch (e) {}
try { Coupon = require("../model/Coupon"); } catch (e) {}

const generateOrderNumber = () => "ORD-" + crypto.randomInt(100000, 1000000);

/**
 * Resolve a cart item into an authoritative product record from MongoDB.
 * Returns null if the product cannot be found or is unavailable.
 */
async function resolveCatalogProduct(item) {
  const id = item && (item.productId || item.id);
  const name = item && item.name ? String(item.name).trim() : "";

  if (isDbConnected() && Product) {
    let prod = null;
    if (isValidObjectId(id)) {
      prod = await Product.findOne({ _id: id, isActive: true, status: "published" }).lean();
    }
    if (!prod && name) {
      prod = await Product.findOne({
        name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
        isActive: true,
        status: "published"
      }).lean();
    }
    if (prod) {
      return {
        fromDb: true,
        productId: prod._id,
        vendorId: prod.vendorId,
        vendorName: prod.vendorName || "Nile Store",
        name: prod.name,
        price: Number(prod.price),
        stock: Number(prod.stock || 0),
        lowStockThreshold: prod.lowStockThreshold || 5
      };
    }
  }

  // Product not found in DB - return null rather than falling back to demo data.
  // The checkout flow should reject orders with unavailable products.
  return null;
}

/**
 * Resolve an active coupon code from the database or coupon model.
 */
async function resolveActiveCoupon(couponCode) {
  if (!couponCode || typeof couponCode !== "string") return null;
  const cleanCode = couponCode.trim().toUpperCase().replace(/\s+/g, "");
  if (!cleanCode) return null;

  if (isDbConnected() && Coupon) {
    const dbCoupon = await Coupon.findOne({ code: cleanCode, active: true }).lean();
    if (dbCoupon) return dbCoupon;
  }

  return null;
}

/**
 * Verify that a user owns an order.
 * Admins own all orders. Regular users own orders matching their userId or email.
 */
function userOwnsOrder(user, order) {
  if (!user || !order) return false;
  if (isAdminRole(user.role)) return true;

  const userId = user._id || user.id;
  if (userId && order.customerId && String(order.customerId) === String(userId)) {
    return true;
  }
  const userEmail = user.email ? String(user.email).toLowerCase().trim() : "";
  const orderEmail = order.customerEmail ? String(order.customerEmail).toLowerCase().trim() : "";
  return Boolean(userEmail && orderEmail && userEmail === orderEmail);
}

// ------------------------------------------------------------------
// CREATE ORDER (CHECKOUT)
// ------------------------------------------------------------------
const createOrder = async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod = "COD",
      couponCode = "",
      paymentDetails = {}
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Your order must contain at least one item." });
    }

    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.address || !shippingAddress.city) {
      return res.status(400).json({ success: false, message: "Please provide a complete shipping address." });
    }

    const allowedMethods = ["COD", "Razorpay", "Card"];
    if (!allowedMethods.includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: "Invalid payment method." });
    }

    // Resolve authoritative product prices & validate quantities server-side
    const formattedItems = [];
    const dbStockAdjustments = [];

    for (const item of items) {
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
        return res.status(400).json({ success: false, message: "Invalid item quantity." });
      }

      const resolved = await resolveCatalogProduct(item);
      if (!resolved) {
        return res.status(400).json({
          success: false,
          message: `Product "${item.name || item.productId || "unknown"}" is unavailable.`
        });
      }

      if (resolved.stock < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${resolved.name}". Available: ${resolved.stock}.`
        });
      }

      // Track stock adjustments for products coming from the database
      if (resolved.fromDb && resolved.productId) {
        dbStockAdjustments.push({ productId: resolved.productId, qty, name: resolved.name });
      }

      formattedItems.push({
        productId: resolved.productId,
        vendorId: isValidObjectId(resolved.vendorId) ? resolved.vendorId : undefined,
        vendorName: resolved.vendorName,
        name: resolved.name,
        price: resolved.price,
        quantity: qty
      });
    }

    // Calculate totals server-side (never trust browser-submitted totals)
    const subtotal = Number(
      formattedItems.reduce((acc, it) => acc + it.price * it.quantity, 0).toFixed(2)
    );

    let appliedCouponCode = "";
    let discountAmount = 0;
    if (couponCode) {
      const coupon = await resolveActiveCoupon(couponCode);
      if (!coupon) {
        return res.status(400).json({ success: false, message: "Invalid or expired coupon code." });
      }
      appliedCouponCode = coupon.code;
      discountAmount = Number(((subtotal * Number(coupon.discount)) / 100).toFixed(2));
      discountAmount = Math.min(discountAmount, subtotal);
    }

    // Shipping fee: free over $100, otherwise $15
    const shipping = subtotal > 100 ? 0 : 15;
    const tax = Number(((subtotal - discountAmount) * 0.05).toFixed(2));
    const totalAmount = Number((subtotal - discountAmount + shipping + tax).toFixed(2));

    let paymentStatus = "pending";
    let razorpayOrderId = "";
    let razorpayPaymentId = "";

    if (paymentMethod !== "COD") {
      const evidence = verifyPaymentEvidence({
        razorpayOrderId: paymentDetails.razorpayOrderId || paymentDetails.razorpay_order_id,
        razorpayPaymentId: paymentDetails.razorpayPaymentId || paymentDetails.razorpay_payment_id,
        razorpaySignature: paymentDetails.razorpaySignature || paymentDetails.razorpay_signature
      });
      if (!evidence.valid) {
        return res.status(400).json({
          success: false,
          message: evidence.message || "Online payment verification failed."
        });
      }
      paymentStatus = "paid";
      razorpayOrderId = paymentDetails.razorpayOrderId || paymentDetails.razorpay_order_id || "";
      razorpayPaymentId = paymentDetails.razorpayPaymentId || paymentDetails.razorpay_payment_id || "";
    }

    // Atomically decrement stock in MongoDB when connected
    if (isDbConnected() && Product && dbStockAdjustments.length > 0) {
      const decremented = [];
      for (const adj of dbStockAdjustments) {
        const updated = await Product.findOneAndUpdate(
          { _id: adj.productId, stock: { $gte: adj.qty } },
          { $inc: { stock: -adj.qty } },
          { new: true }
        );
        if (!updated) {
          // Roll back any earlier decrements
          for (const done of decremented) {
            await Product.findByIdAndUpdate(done.productId, { $inc: { stock: done.qty } }).catch(() => null);
          }
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for "${adj.name}".`
          });
        }
        decremented.push(adj);
      }
    }

    const orderNumber = generateOrderNumber();
    const rawUserId = req.user ? req.user._id || req.user.id : undefined;
    const customerId = isValidObjectId(rawUserId) ? rawUserId : undefined;
    const customerName = String(shippingAddress.fullName).trim();
    const customerEmail = String(
      shippingAddress.email || (req.user && req.user.email) || ""
    )
      .trim()
      .toLowerCase();

    const orderData = {
      orderNumber,
      customerId,
      customerName,
      customerEmail,
      shippingAddress,
      items: formattedItems,
      subtotal,
      discount: discountAmount,
      shippingFee: shipping,
      taxFee: tax,
      couponCode: appliedCouponCode,
      totalAmount,
      paymentMethod,
      razorpayOrderId,
      razorpayPaymentId,
      status: "pending",
      paymentStatus,
      createdAt: new Date().toISOString()
    };

    if (isDbConnected() && Order) {
      const newOrder = new Order({
        orderNumber,
        customerId,
        customerName,
        customerEmail,
        shippingAddress,
        items: formattedItems,
        subtotal,
        discount: discountAmount,
        shippingFee: shipping,
        taxFee: tax,
        couponCode: appliedCouponCode,
        totalAmount,
        paymentMethod,
        razorpayOrderId,
        razorpayPaymentId,
        status: "pending",
        paymentStatus
      });
      await newOrder.save();
      orderData._id = newOrder._id;
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order: orderData
    });
  } catch (error) {
    console.error("Create order error:", error);
    return res.status(500).json({ success: false, message: "Failed to place order.", error: error.message });
  }
};

// ------------------------------------------------------------------
// GET CUSTOMER'S ORDERS
// ------------------------------------------------------------------
const getMyOrders = async (req, res) => {
  try {
    const userId = req.user ? req.user._id || req.user.id : null;
    const userEmail = req.user && req.user.email ? String(req.user.email).toLowerCase().trim() : null;

    if (!userId && !userEmail) {
      return res.status(401).json({ success: false, message: "Authentication required to view orders." });
    }

    if (isDbConnected() && Order) {
      const orClauses = [];
      if (isValidObjectId(userId)) {
        orClauses.push({ customerId: userId });
      }
      if (userEmail) {
        orClauses.push({ customerEmail: userEmail });
      }
      if (orClauses.length > 0) {
        const dbOrders = await Order.find({ $or: orClauses }).sort({ createdAt: -1 }).lean();
        return res.status(200).json({ success: true, count: dbOrders.length, orders: dbOrders });
      }
    }

    return res.status(200).json({ success: true, count: 0, orders: [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ------------------------------------------------------------------
// GET SINGLE ORDER (TRACKING)
// ------------------------------------------------------------------
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    let order = null;

    if (isDbConnected() && Order) {
      order = await Order.findOne({
        $or: [{ orderNumber: id }, ...(isValidObjectId(id) ? [{ _id: id }] : [])]
      }).lean();
    }

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (!userOwnsOrder(req.user, order)) {
      return res.status(403).json({ success: false, message: "Access denied. You do not own this order." });
    }

    return res.status(200).json({ success: true, order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ------------------------------------------------------------------
// CANCEL ORDER
// ------------------------------------------------------------------
const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected() && Order) {
      const dbOrder = await Order.findOne({
        $or: [{ orderNumber: id }, ...(isValidObjectId(id) ? [{ _id: id }] : [])]
      });

      if (dbOrder) {
        if (!userOwnsOrder(req.user, dbOrder)) {
          return res.status(403).json({ success: false, message: "Access denied. You do not own this order." });
        }
        if (!["pending", "processing"].includes(dbOrder.status)) {
          return res.status(400).json({
            success: false,
            message: `Cannot cancel an order with status "${dbOrder.status}".`
          });
        }
        dbOrder.status = "cancelled";
        await dbOrder.save();
        return res.status(200).json({ success: true, message: "Order cancelled successfully." });
      }
    }

    return res.status(404).json({ success: false, message: "Order not found." });
  } catch (error) {
    console.error("Cancel order error:", error);
    return res.status(500).json({ success: false, message: "Failed to cancel order.", error: error.message });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder
};