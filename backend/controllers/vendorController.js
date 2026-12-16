const Product = require("../model/product");
const Category = require("../model/categories");
const Order = require("../model/Order");
const Promotion = require("../model/Promotion");
const Notification = require("../model/Notification");
const VendorProfile = require("../model/VendorProfile");
const { isDbConnected, isValidObjectId, escapeRegex } = require("../config/security");
const { memoryOrders } = require("../config/demoStore");

// In-memory fallback stores for offline / demo mode
const memoryVendorProducts = new Map();
const memoryVendorCategories = ["Electronics", "Fashion", "Home & Living", "Beauty", "Sports", "Kids"];
const memoryVendorPromos = new Map();
const memoryVendorProfiles = new Map();
const memoryVendorNotifs = new Map();

const useDbForVendor = (vendorId) => isDbConnected() && isValidObjectId(vendorId);

const getDashboardStats = async (req, res) => {
  try {
    const vendorId = req.vendorId;

    if (useDbForVendor(vendorId)) {
      const [totalProducts, pendingOrders, salesAggregation, unreadNotifs] = await Promise.all([
        Product.countDocuments({ vendorId, isActive: true }),
        Order.countDocuments({ "items.vendorId": vendorId, status: "pending" }),
        Order.aggregate([
          { $match: { "items.vendorId": vendorId, status: { $in: ["paid", "delivered", "shipped"] } } },
          { $unwind: "$items" },
          { $match: { "items.vendorId": vendorId } },
          { $group: { _id: null, totalSales: { $sum: { $multiply: ["$items.price", "$items.quantity"] } } } }
        ]),
        Notification.countDocuments({ vendorId, isRead: false })
      ]);

      const totalSales = salesAggregation.length > 0 ? salesAggregation[0].totalSales : 0;

      return res.status(200).json({
        success: true,
        stats: {
          totalProducts,
          pendingOrders,
          totalSales: Number(totalSales.toFixed(2)),
          notifications: unreadNotifs
        }
      });
    }

    const key = String(vendorId);
    const prods = memoryVendorProducts.get(key) || [];
    const notifs = memoryVendorNotifs.get(key) || [];
    return res.status(200).json({
      success: true,
      stats: {
        totalProducts: prods.length,
        pendingOrders: memoryOrders.filter((o) => o.status === "pending").length,
        totalSales: 0,
        notifications: notifs.filter((n) => !n.isRead).length
      }
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch dashboard stats", error: error.message });
  }
};

const getSalesMetrics = async (req, res) => {
  try {
    const vendorId = req.vendorId;

    if (!useDbForVendor(vendorId)) {
      return res.status(200).json({
        success: true,
        metrics: { thisWeek: 0, thisMonth: 0, avgOrderValue: 0 }
      });
    }

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [weekSalesAgg, monthSalesAgg, allOrdersAgg] = await Promise.all([
      Order.aggregate([
        {
          $match: {
            "items.vendorId": vendorId,
            status: { $in: ["paid", "delivered", "shipped"] },
            createdAt: { $gte: sevenDaysAgo }
          }
        },
        { $unwind: "$items" },
        { $match: { "items.vendorId": vendorId } },
        { $group: { _id: null, total: { $sum: { $multiply: ["$items.price", "$items.quantity"] } } } }
      ]),
      Order.aggregate([
        {
          $match: {
            "items.vendorId": vendorId,
            status: { $in: ["paid", "delivered", "shipped"] },
            createdAt: { $gte: thirtyDaysAgo }
          }
        },
        { $unwind: "$items" },
        { $match: { "items.vendorId": vendorId } },
        { $group: { _id: null, total: { $sum: { $multiply: ["$items.price", "$items.quantity"] } } } }
      ]),
      Order.aggregate([
        {
          $match: {
            "items.vendorId": vendorId,
            status: { $in: ["paid", "delivered", "shipped"] }
          }
        },
        { $unwind: "$items" },
        { $match: { "items.vendorId": vendorId } },
        { $group: { _id: "$_id", orderVendorTotal: { $sum: { $multiply: ["$items.price", "$items.quantity"] } } } },
        { $group: { _id: null, avgOrderValue: { $avg: "$orderVendorTotal" } } }
      ])
    ]);

    const thisWeek = weekSalesAgg.length > 0 ? weekSalesAgg[0].total : 0;
    const thisMonth = monthSalesAgg.length > 0 ? monthSalesAgg[0].total : 0;
    const avgOrderValue = allOrdersAgg.length > 0 ? allOrdersAgg[0].avgOrderValue : 0;

    return res.status(200).json({
      success: true,
      metrics: {
        thisWeek: Number(thisWeek.toFixed(2)),
        thisMonth: Number(thisMonth.toFixed(2)),
        avgOrderValue: Number(avgOrderValue.toFixed(2))
      }
    });
  } catch (error) {
    console.error("Sales metrics error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch sales metrics", error: error.message });
  }
};

const getProducts = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    if (useDbForVendor(vendorId)) {
      const products = await Product.find({ vendorId, isActive: true }).sort({ createdAt: -1 }).lean();
      return res.status(200).json({ success: true, count: products.length, products });
    }
    const products = memoryVendorProducts.get(String(vendorId)) || [];
    return res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    console.error("Get products error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch products", error: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const { name, price, stock, category, description, images } = req.body;

    if (!name || !String(name).trim() || price === undefined || stock === undefined) {
      return res.status(400).json({ success: false, message: "Name, price, and stock are required." });
    }

    const numPrice = Number(price);
    const numStock = Number(stock);
    if (!Number.isFinite(numPrice) || numPrice < 0 || !Number.isFinite(numStock) || numStock < 0) {
      return res.status(400).json({ success: false, message: "Price and stock must be valid non-negative numbers." });
    }

    if (useDbForVendor(vendorId)) {
      const newProduct = new Product({
        name: String(name).trim(),
        price: numPrice,
        stock: numStock,
        category: category || "General",
        description: description || "",
        images: Array.isArray(images) ? images : [],
        vendorId,
        vendorName: req.user ? `${req.user.FName || ""} ${req.user.LName || ""}`.trim() : "",
        isActive: true
      });

      await newProduct.save();

      if (newProduct.stock <= newProduct.lowStockThreshold) {
        await Notification.create({
          vendorId,
          message: `Product "${newProduct.name}" is low on stock (${newProduct.stock} remaining).`,
          type: "stock"
        });
      }

      return res.status(201).json({ success: true, message: "Product created successfully", product: newProduct });
    }

    const key = String(vendorId);
    const list = memoryVendorProducts.get(key) || [];
    const prod = {
      _id: "vp_" + Date.now(),
      name: String(name).trim(),
      price: numPrice,
      stock: numStock,
      category: category || "General",
      description: description || "",
      images: Array.isArray(images) ? images : [],
      vendorId,
      isActive: true
    };
    list.unshift(prod);
    memoryVendorProducts.set(key, list);
    return res.status(201).json({ success: true, message: "Product created successfully", product: prod });
  } catch (error) {
    console.error("Create product error:", error);
    return res.status(500).json({ success: false, message: "Failed to create product", error: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const { id } = req.params;

    if (useDbForVendor(vendorId)) {
      if (!isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: "Invalid product ID." });
      }
      const product = await Product.findOneAndDelete({ _id: id, vendorId });
      if (!product) {
        return res.status(404).json({ success: false, message: "Product not found or not owned by vendor." });
      }
      return res.status(200).json({ success: true, message: "Product removed successfully." });
    }

    const key = String(vendorId);
    const list = memoryVendorProducts.get(key) || [];
    const next = list.filter((p) => String(p._id) !== String(id));
    if (next.length === list.length) {
      return res.status(404).json({ success: false, message: "Product not found or not owned by vendor." });
    }
    memoryVendorProducts.set(key, next);
    return res.status(200).json({ success: true, message: "Product removed successfully." });
  } catch (error) {
    console.error("Delete product error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete product", error: error.message });
  }
};

const getInventory = async (req, res) => {
  try {
    const vendorId = req.vendorId;

    if (useDbForVendor(vendorId)) {
      const products = await Product.find({ vendorId, isActive: true })
        .select("name stock lowStockThreshold updatedAt")
        .sort({ stock: 1 })
        .lean();

      const inventory = products.map((p) => {
        const isLow = p.stock <= (p.lowStockThreshold || 5);
        return {
          id: p._id,
          name: p.name,
          stock: p.stock,
          status: isLow ? "Low stock" : "In stock",
          isLow
        };
      });

      return res.status(200).json({ success: true, inventory });
    }

    const list = memoryVendorProducts.get(String(vendorId)) || [];
    const inventory = list.map((p) => {
      const isLow = p.stock <= 5;
      return { id: p._id, name: p.name, stock: p.stock, status: isLow ? "Low stock" : "In stock", isLow };
    });
    return res.status(200).json({ success: true, inventory });
  } catch (error) {
    console.error("Get inventory error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch inventory", error: error.message });
  }
};

const updateStock = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const { id } = req.params;
    const numStock = Number(req.body.stock);

    if (!Number.isFinite(numStock) || numStock < 0) {
      return res.status(400).json({ success: false, message: "Valid non-negative stock number is required." });
    }

    if (useDbForVendor(vendorId)) {
      if (!isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: "Invalid product ID." });
      }
      const product = await Product.findOneAndUpdate(
        { _id: id, vendorId },
        { stock: numStock },
        { new: true }
      );
      if (!product) {
        return res.status(404).json({ success: false, message: "Product not found or unauthorized." });
      }
      if (product.stock <= product.lowStockThreshold) {
        await Notification.create({
          vendorId,
          message: `Product "${product.name}" is low on stock (${product.stock} units).`,
          type: "stock"
        });
      }
      return res.status(200).json({ success: true, message: "Stock updated successfully", product });
    }

    const list = memoryVendorProducts.get(String(vendorId)) || [];
    const prod = list.find((p) => String(p._id) === String(id));
    if (!prod) {
      return res.status(404).json({ success: false, message: "Product not found or unauthorized." });
    }
    prod.stock = numStock;
    return res.status(200).json({ success: true, message: "Stock updated successfully", product: prod });
  } catch (error) {
    console.error("Update stock error:", error);
    return res.status(500).json({ success: false, message: "Failed to update stock", error: error.message });
  }
};

const getCategories = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    if (useDbForVendor(vendorId)) {
      const [categories, counts] = await Promise.all([
        Category.find().sort({ name: 1 }).lean(),
        Product.aggregate([
          { $match: { vendorId, isActive: true } },
          { $group: { _id: "$category", count: { $sum: 1 } } }
        ])
      ]);

      const countMap = {};
      counts.forEach((c) => {
        countMap[c._id] = c.count;
      });

      const list = categories.map((c) => ({
        id: c._id,
        name: c.name,
        productCount: countMap[c.name] || 0
      }));

      return res.status(200).json({ success: true, categories: list });
    }

    const prods = memoryVendorProducts.get(String(vendorId)) || [];
    const list = memoryVendorCategories.map((name, idx) => ({
      id: `cat_${idx}`,
      name,
      productCount: prods.filter((p) => p.category === name).length
    }));
    return res.status(200).json({ success: true, categories: list });
  } catch (error) {
    console.error("Get categories error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch categories", error: error.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Category name is required." });
    }

    const trimmed = String(name).trim();
    if (isDbConnected()) {
      const existing = await Category.findOne({ name: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, "i") } });
      if (existing) {
        return res.status(200).json({ success: true, message: "Category already exists", category: existing });
      }
      const newCat = new Category({ name: trimmed });
      await newCat.save();
      return res.status(201).json({ success: true, message: "Category created", category: newCat });
    }

    if (!memoryVendorCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      memoryVendorCategories.push(trimmed);
    }
    return res.status(201).json({ success: true, message: "Category created", category: { name: trimmed } });
  } catch (error) {
    console.error("Create category error:", error);
    return res.status(500).json({ success: false, message: "Failed to create category", error: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    if (useDbForVendor(vendorId)) {
      const orders = await Order.find({ "items.vendorId": vendorId }).sort({ createdAt: -1 }).lean();
      const mapped = orders.map((o) => {
        const vendorItems = o.items.filter((item) => String(item.vendorId) === String(vendorId));
        const vendorAmount = vendorItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

        return {
          id: o.orderNumber,
          dbId: o._id,
          customer: o.customerName,
          amount: Number(vendorAmount.toFixed(2)),
          status: o.status,
          createdAt: o.createdAt
        };
      });
      return res.status(200).json({ success: true, count: mapped.length, orders: mapped });
    }

    const mapped = memoryOrders.map((o) => ({
      id: o.orderNumber,
      dbId: o._id || o.orderNumber,
      customer: o.customerName,
      amount: Number(o.totalAmount || 0),
      status: o.status,
      createdAt: o.createdAt
    }));
    return res.status(200).json({ success: true, count: mapped.length, orders: mapped });
  } catch (error) {
    console.error("Get orders error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch orders", error: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["pending", "paid", "processing", "shipped", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value." });
    }

    if (useDbForVendor(vendorId)) {
      if (!isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: "Invalid order ID." });
      }
      const order = await Order.findOneAndUpdate(
        { _id: id, "items.vendorId": vendorId },
        { status },
        { new: true }
      );
      if (!order) {
        return res.status(404).json({ success: false, message: "Order not found or unauthorized." });
      }
      return res.status(200).json({ success: true, message: "Order status updated", order });
    }

    const order = memoryOrders.find((o) => o.orderNumber === id || String(o._id) === id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    order.status = status;
    return res.status(200).json({ success: true, message: "Order status updated", order });
  } catch (error) {
    console.error("Update order status error:", error);
    return res.status(500).json({ success: false, message: "Failed to update order status", error: error.message });
  }
};

const getPromotions = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    if (useDbForVendor(vendorId)) {
      const promotions = await Promotion.find({ vendorId, isActive: true }).sort({ createdAt: -1 }).lean();
      return res.status(200).json({ success: true, promotions });
    }
    const promotions = memoryVendorPromos.get(String(vendorId)) || [];
    return res.status(200).json({ success: true, promotions });
  } catch (error) {
    console.error("Get promotions error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch promotions", error: error.message });
  }
};

const createPromotion = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const { name, discountPercentage, code } = req.body;
    const discount = Number(discountPercentage);

    if (!name || !String(name).trim() || !Number.isFinite(discount) || discount < 1 || discount > 100) {
      return res.status(400).json({
        success: false,
        message: "Promotion name and discount percentage (1-100) are required."
      });
    }

    if (useDbForVendor(vendorId)) {
      const promo = new Promotion({
        vendorId,
        name: String(name).trim(),
        discountPercentage: discount,
        code: code || "",
        isActive: true
      });
      await promo.save();
      return res.status(201).json({ success: true, message: "Promotion created successfully", promotion: promo });
    }

    const key = String(vendorId);
    const list = memoryVendorPromos.get(key) || [];
    const promo = {
      _id: "promo_" + Date.now(),
      vendorId,
      name: String(name).trim(),
      discountPercentage: discount,
      code: code || "",
      isActive: true
    };
    list.unshift(promo);
    memoryVendorPromos.set(key, list);
    return res.status(201).json({ success: true, message: "Promotion created successfully", promotion: promo });
  } catch (error) {
    console.error("Create promotion error:", error);
    return res.status(500).json({ success: false, message: "Failed to create promotion", error: error.message });
  }
};

const deletePromotion = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const { id } = req.params;

    if (useDbForVendor(vendorId)) {
      if (!isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: "Invalid promotion ID." });
      }
      const promo = await Promotion.findOneAndDelete({ _id: id, vendorId });
      if (!promo) {
        return res.status(404).json({ success: false, message: "Promotion not found or unauthorized." });
      }
      return res.status(200).json({ success: true, message: "Promotion removed." });
    }

    const key = String(vendorId);
    const list = memoryVendorPromos.get(key) || [];
    const next = list.filter((p) => String(p._id) !== String(id));
    if (next.length === list.length) {
      return res.status(404).json({ success: false, message: "Promotion not found or unauthorized." });
    }
    memoryVendorPromos.set(key, next);
    return res.status(200).json({ success: true, message: "Promotion removed." });
  } catch (error) {
    console.error("Delete promotion error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete promotion", error: error.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    let profile = null;

    if (useDbForVendor(vendorId)) {
      profile = await VendorProfile.findOne({ vendorId }).lean();
    } else {
      profile = memoryVendorProfiles.get(String(vendorId)) || null;
    }

    if (!profile) {
      profile = {
        storeName: `${req.user.FName || "My"} Store`,
        contactEmail: req.user.email || "",
        phone: "",
        address: "",
        description: "",
        logoUrl: ""
      };
    }

    return res.status(200).json({ success: true, profile });
  } catch (error) {
    console.error("Get profile error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch store profile", error: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const { storeName, contactEmail, phone, address, description, logoUrl } = req.body;

    if (useDbForVendor(vendorId)) {
      const updated = await VendorProfile.findOneAndUpdate(
        { vendorId },
        {
          storeName: storeName || `${req.user.FName || "My"}'s Store`,
          contactEmail,
          phone,
          address,
          description,
          logoUrl
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      return res.status(200).json({ success: true, message: "Store profile updated successfully", profile: updated });
    }

    const updated = {
      vendorId,
      storeName: storeName || `${req.user.FName || "My"}'s Store`,
      contactEmail: contactEmail || req.user.email || "",
      phone: phone || "",
      address: address || "",
      description: description || "",
      logoUrl: logoUrl || ""
    };
    memoryVendorProfiles.set(String(vendorId), updated);
    return res.status(200).json({ success: true, message: "Store profile updated successfully", profile: updated });
  } catch (error) {
    console.error("Update profile error:", error);
    return res.status(500).json({ success: false, message: "Failed to update store profile", error: error.message });
  }
};

const getNotifications = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    let notifications = [];

    if (useDbForVendor(vendorId)) {
      notifications = await Notification.find({ vendorId }).sort({ createdAt: -1 }).limit(20).lean();
    } else {
      notifications = memoryVendorNotifs.get(String(vendorId)) || [];
    }

    const formatted = notifications.map((n) => {
      const diffMs = Date.now() - new Date(n.createdAt).getTime();
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHours / 24);
      let timeStr = `${diffHours}h ago`;
      if (diffHours < 1) timeStr = "just now";
      else if (diffDays >= 1) timeStr = `${diffDays}d ago`;

      return {
        id: n._id,
        text: n.message,
        time: timeStr,
        isRead: n.isRead,
        type: n.type
      };
    });

    return res.status(200).json({ success: true, count: formatted.length, notifications: formatted });
  } catch (error) {
    console.error("Get notifications error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch notifications", error: error.message });
  }
};

const markNotificationAsRead = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const { id } = req.params;

    if (useDbForVendor(vendorId)) {
      if (!isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: "Invalid notification ID." });
      }
      await Notification.findOneAndUpdate({ _id: id, vendorId }, { isRead: true });
    } else {
      const list = memoryVendorNotifs.get(String(vendorId)) || [];
      const item = list.find((n) => String(n._id) === String(id));
      if (item) item.isRead = true;
    }

    return res.status(200).json({ success: true, message: "Notification marked as read." });
  } catch (error) {
    console.error("Mark notification read error:", error);
    return res.status(500).json({ success: false, message: "Failed to update notification", error: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getSalesMetrics,
  getProducts,
  createProduct,
  deleteProduct,
  getInventory,
  updateStock,
  getCategories,
  createCategory,
  getOrders,
  updateOrderStatus,
  getPromotions,
  createPromotion,
  deletePromotion,
  getProfile,
  updateProfile,
  getNotifications,
  markNotificationAsRead
};
