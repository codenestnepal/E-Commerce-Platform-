const { isDbConnected, isValidObjectId } = require("../config/security");

let Cart;
try {
  Cart = require("../model/cart");
} catch (e) {
  Cart = null;
}

/**
 * Get the cart for the current user (authenticated or guest).
 * - Authenticated users: query MongoDB cart collection.
 * - Guest users: return empty cart (frontend localStorage handles cart).
 */
const getCart = async (req, res) => {
  try {
    const userId = req.user ? req.user._id || req.user.id : null;

    if (isDbConnected() && Cart && userId && isValidObjectId(userId)) {
      const cart = await Cart.find({ user: userId }).populate("product").lean();
      if (cart && cart.length > 0) {
        return res.status(200).json({ success: true, items: cart });
      }
    }

    // Return empty cart - frontend can maintain localStorage cart for guests
    return res.status(200).json({ success: true, items: [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Add a product to the cart.
 * - Server-side validation of product availability and stock.
 * - For authenticated users, persists to MongoDB.
 * - For guests, returns success but relies on frontend localStorage.
 */
const addToCart = async (req, res) => {
  try {
    const userId = req.user ? req.user._id || req.user.id : "guest_user";
    const { productId, quantity = 1, name, price, image } = req.body;
    const qty = parseInt(quantity, 10);

    if (!productId && !name) {
      return res.status(400).json({ success: false, message: "Product identification required." });
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      return res.status(400).json({ success: false, message: "Quantity must be between 1 and 100." });
    }

    // Try to resolve product from DB to validate stock
    let resolved = null;
    if (isDbConnected() && Product) {
      if (isValidObjectId(productId)) {
        resolved = await Product.findOne({ _id: productId, isActive: true, status: "published" }).lean();
      }
    }

    // Stock validation: only if we have a DB product record
    if (resolved && resolved.stock < qty) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock for "${resolved.name}". Available: ${resolved.stock}.`
      });
    }

    if (isDbConnected() && Cart && isValidObjectId(userId) && isValidObjectId(productId)) {
      let existing = await Cart.findOne({ user: userId, product: productId });
      if (existing) {
        existing.quantity += qty;
        await existing.save();
        return res.status(200).json({ success: true, message: "Cart quantity updated.", item: existing });
      }
      const item = await Cart.create({
        user: userId,
        product: productId,
        quantity: qty
      });
      return res.status(201).json({ success: true, message: "Item added to cart.", item });
    }

    // For guests or when DB is unavailable, return success with guidance
    // The frontend should handle localStorage cart persistence
    return res.status(200).json({
      success: true,
      message: "Item added to cart (local storage).",
      item: { productId, name, price: Number(price) || 0, image: image || "", quantity: qty }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Update a cart item's quantity.
 * - For authenticated users: updates MongoDB document.
 * - For guests: updates localStorage via frontend.
 */
const updateCartItem = async (req, res) => {
  try {
    const userId = req.user ? req.user._id || req.user.id : null;
    const { id } = req.params;
    const qty = parseInt(req.body.quantity, 10);

    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      return res.status(400).json({ success: false, message: "Quantity must be between 1 and 100." });
    }

    if (isDbConnected() && Cart && isValidObjectId(userId) && isValidObjectId(id)) {
      const updated = await Cart.findOneAndUpdate(
        { $or: [{ _id: id }, { product: id }], user: userId },
        { quantity: qty },
        { new: true }
      );
      if (updated) {
        return res.status(200).json({ success: true, message: "Quantity updated.", item: updated });
      }
    }

    return res.status(404).json({ success: false, message: "Cart item not found." });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Remove a cart item.
 * - For authenticated users: removes from MongoDB.
 * - For guests: removes from localStorage via frontend.
 */
const removeCartItem = async (req, res) => {
  try {
    const userId = req.user ? req.user._id || req.user.id : null;
    const { id } = req.params;

    if (isDbConnected() && Cart && isValidObjectId(userId) && isValidObjectId(id)) {
      await Cart.findOneAndDelete({ $or: [{ _id: id }, { product: id }], user: userId });
    }

    return res.status(200).json({
      success: true,
      message: "Item removed from cart."
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Clear the entire cart.
 * - For authenticated users: clears MongoDB cart.
 * - For guests: clears localStorage via frontend.
 */
const clearCart = async (req, res) => {
  try {
    const userId = req.user ? req.user._id || req.user.id : null;

    if (isDbConnected() && Cart && isValidObjectId(userId)) {
      await Cart.deleteMany({ user: userId });
    }

    return res.status(200).json({
      success: true,
      message: "Cart cleared."
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
  clearCart
};