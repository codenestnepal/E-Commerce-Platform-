const express = require("express");
const router = express.Router();
const vendorController = require("../controllers/vendorController");
const vendorAuth = require("../middleware/vendorAuth");

// All vendor routes require authentication & vendor role
router.use(vendorAuth);

// Dashboard & Sales Analytics
router.get("/dashboard/stats", vendorController.getDashboardStats);
router.get("/sales/metrics", vendorController.getSalesMetrics);

// Product Management
router.get("/products", vendorController.getProducts);
router.post("/products", vendorController.createProduct);
router.delete("/products/:id", vendorController.deleteProduct);

// Inventory Management
router.get("/inventory", vendorController.getInventory);
router.patch("/inventory/:id", vendorController.updateStock);

// Category Management
router.get("/categories", vendorController.getCategories);
router.post("/categories", vendorController.createCategory);

// Orders Management
router.get("/orders", vendorController.getOrders);
router.patch("/orders/:id/status", vendorController.updateOrderStatus);

// Promotions Management
router.get("/promotions", vendorController.getPromotions);
router.post("/promotions", vendorController.createPromotion);
router.delete("/promotions/:id", vendorController.deletePromotion);

// Store Profile Management
router.get("/profile", vendorController.getProfile);
router.put("/profile", vendorController.updateProfile);

// Notifications
router.get("/notifications", vendorController.getNotifications);
router.patch("/notifications/:id/read", vendorController.markNotificationAsRead);

module.exports = router;