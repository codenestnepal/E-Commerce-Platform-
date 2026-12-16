const { isDbConnected, isValidObjectId } = require("../config/security");

let Cart;
try {
  Cart = require("../model/cart");
} catch (e) {
  Cart = null;
}

const memoryCarts = new Map();

const getUserId = (req) => {
  return req.user ? String(req.user.id || req.user._id) : "guest_user";
};

const addToCart = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { productId, quantity = 1, name, price, image } = req.body;
    const qty = parseInt(quantity, 10);

    if (!productId && !name) {
      return res.status(400).json({ success: false, message: "Product identification required." });
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      return res.status(400).json({ success: false, message: "Quantity must be between 1 and 100." });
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

    const userCart = memoryCarts.get(userId) || [];
    const prodKey = productId || name;
    const existing = userCart.find((it) => it.productId === prodKey || it.name === name);

    if (existing) {
      existing.quantity += qty;
    } else {
      userCart.push({
        id: "c_" + Date.now(),
        productId: prodKey,
        name: name || "Product",
        price: Number(price) || 0,
        image: image || "",
        quantity: qty
      });
    }

    memoryCarts.set(userId, userCart);

    return res.status(200).json({
      success: true,
      message: "Cart updated.",
      cart: userCart
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getCart = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (isDbConnected() && Cart && isValidObjectId(userId)) {
      const cart = await Cart.find({ user: userId }).populate("product").lean();
      if (cart && cart.length > 0) {
        return res.status(200).json({ success: true, items: cart });
      }
    }

    const items = memoryCarts.get(userId) || [];
    return res.status(200).json({ success: true, items });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const updateCartItem = async (req, res) => {
  try {
    const userId = getUserId(req);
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

    const userCart = memoryCarts.get(userId) || [];
    const item = userCart.find((it) => it.id === id || it.productId === id || it.name === id);
    if (item) {
      item.quantity = qty;
      return res.status(200).json({ success: true, message: "Quantity updated.", cart: userCart });
    }

    return res.status(404).json({ success: false, message: "Cart item not found." });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const removeCartItem = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (isDbConnected() && Cart && isValidObjectId(userId) && isValidObjectId(id)) {
      await Cart.findOneAndDelete({ $or: [{ _id: id }, { product: id }], user: userId });
    }

    let userCart = memoryCarts.get(userId) || [];
    userCart = userCart.filter((it) => it.id !== id && it.productId !== id && it.name !== id);
    memoryCarts.set(userId, userCart);

    return res.status(200).json({
      success: true,
      message: "Item removed from cart.",
      cart: userCart
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const clearCart = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (isDbConnected() && Cart && isValidObjectId(userId)) {
      await Cart.deleteMany({ user: userId });
    }

    memoryCarts.delete(userId);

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
