const bcrypt = require("bcrypt");
const {
  signToken,
  isDbConnected,
  isValidObjectId,
  isAdminRole
} = require("../config/security");
const {
  memoryUsers,
  memoryCoupons,
  defaultCatalog
} = require("../config/demoStore");

let User, VendorProfile, Product, Category, Order, Coupon, Review, Announcement, Setting, Role;
try { User = require("../model/User"); } catch (e) {}
try { VendorProfile = require("../model/VendorProfile"); } catch (e) {}
try { Product = require("../model/product"); } catch (e) {}
try { Category = require("../model/categories"); } catch (e) {}
try { Order = require("../model/Order"); } catch (e) {}
try { Coupon = require("../model/Coupon"); } catch (e) {}
try { Review = require("../model/Review"); } catch (e) {}
try { Announcement = require("../model/Announcement"); } catch (e) {}
try { Setting = require("../model/Setting"); } catch (e) {}
try { Role = require("../model/Role"); } catch (e) {}

const PERMS = [
  "Manage users",
  "Manage vendors",
  "Manage products",
  "Manage orders",
  "Manage payments",
  "View reports",
  "Manage settings"
];
const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const uid = () => "id_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

let memoryStore = {
  users: Array.from(memoryUsers.values()).map((u) => ({
    id: String(u._id),
    name: `${u.FName || ""} ${u.LName || ""}`.trim() || u.email,
    email: u.email,
    role: u.role,
    status: u.status || "active",
    createdAt: new Date().toISOString()
  })),
  vendors: [
    { id: "v_cookie", store: "Cookie Shop", owner: "Pat Smith", email: "pat@mail.com", status: "approved", rate: 8.5 },
    { id: "v_tech", store: "Tech Extreme", owner: "Sau Rivera", email: "sau@mail.com", status: "approved", rate: 10.0 },
    { id: "v_fashion", store: "Urban Trends Boutique", owner: "Marcus Brody", email: "marcus@customer.com", status: "pending", rate: null }
  ],
  categories: ["Electronics", "Fashion", "Home & Living", "Beauty", "Sports", "Kids"],
  products: defaultCatalog.slice(0, 6).map((p) => ({
    id: String(p._id),
    name: p.name,
    vendorId: p.vendorId || "v_tech",
    category: p.category,
    price: p.price,
    status: p.status || "published",
    stock: p.stock || 0
  })),
  orders: [
    { id: "ORD-94812", customer: "Elena Vance", vendorId: "v_tech", amount: 899.99, status: "delivered", payment: "paid", createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
    { id: "ORD-94813", customer: "Elena Vance", vendorId: "v_cookie", amount: 49.98, status: "shipped", payment: "paid", createdAt: new Date(Date.now() - 86400000).toISOString() },
    { id: "ORD-94814", customer: "Marcus Brody", vendorId: "v_tech", amount: 199.50, status: "processing", payment: "paid", createdAt: new Date().toISOString() },
    { id: "ORD-94815", customer: "Pat Smith", vendorId: "v_fashion", amount: 79.00, status: "pending", payment: "pending", createdAt: new Date().toISOString() }
  ],
  commission: 10,
  coupons: memoryCoupons,
  reviews: [
    { id: "rev_1", type: "Review", from: "Elena Vance", vendorId: "v_tech", about: "Smartphone Pro Max", text: "Outstanding phone, arrived well packaged and in mint condition!", status: "open", createdAt: new Date().toISOString() },
    { id: "rev_2", type: "Complaint", from: "Marcus Brody", vendorId: "v_cookie", about: "Order delivery time", text: "The delivery took 4 days instead of 2. Good product though.", status: "open", createdAt: new Date().toISOString() }
  ],
  announcements: [
    { id: "ann_1", title: "Holiday Marketplace Fee Reduction", message: "Platform fee reduced by 2% for all verified vendors during the promotional week.", audience: "Vendors", date: new Date().toISOString() },
    { id: "ann_2", title: "Welcome to Nile Portal v2", message: "Enjoy the enhanced catalog speed, instant refund handling, and coupon manager.", audience: "Everyone", date: new Date().toISOString() }
  ],
  settings: { name: "Nile Marketplace", email: "support@nile.com", vreg: "open", maint: "off" },
  roles: [
    { id: "ro_super", name: "Super Admin", locked: true, perms: PERMS.slice() },
    { id: "ro_mgr", name: "Manager", locked: false, perms: ["Manage vendors", "Manage products", "Manage orders", "View reports"] },
    { id: "ro_sup", name: "Support", locked: false, perms: ["Manage orders"] }
  ]
};

const findVendor = (id) => memoryStore.vendors.find((v) => v.id === id);
const rateOf = (v) =>
  v && v.rate !== null && v.rate !== undefined && v.rate !== ""
    ? Number(v.rate)
    : Number(memoryStore.commission);
const paidOrders = () => memoryStore.orders.filter((o) => o.payment === "paid");
const sum = (arr) => arr.reduce((s, o) => s + Number(o.amount || 0), 0);
const vendorPaid = (id) => sum(paidOrders().filter((o) => o.vendorId === id));
const commissionOf = (v) => (vendorPaid(v.id) * rateOf(v)) / 100;

const seedDatabaseIfNeeded = async () => {
  if (!isDbConnected() || !User) return;
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0 && process.env.NODE_ENV !== "production") {
      const demoPassword = process.env.ADMIN_DEMO_PASSWORD;
      if (!demoPassword) {
        console.warn("[Admin Seeder] ADMIN_DEMO_PASSWORD not set; skipping demo account initialization.");
      } else {
        const hashedPassword = await bcrypt.hash(demoPassword, 10);
        await User.create([
          { FName: "Platform", LName: "Admin", email: "admin@nile.com", password: hashedPassword, role: "Super Admin", status: "active", verified: true },
          { FName: "Pat", LName: "Smith", email: "pat@mail.com", password: hashedPassword, role: "vendor", status: "active", verified: true },
          { FName: "Sau", LName: "Rivera", email: "sau@mail.com", password: hashedPassword, role: "vendor", status: "active", verified: true }
        ]);
      }
    }

    if (Category && (await Category.countDocuments()) === 0) {
      await Category.create(memoryStore.categories.map((name) => ({ name })));
    }
    if (Setting && !(await Setting.findOne())) {
      await Setting.create({
        name: memoryStore.settings.name,
        email: memoryStore.settings.email,
        vreg: memoryStore.settings.vreg,
        maint: memoryStore.settings.maint,
        defaultCommissionRate: memoryStore.commission
      });
    }
    if (Role && (await Role.countDocuments()) === 0) {
      await Role.create(memoryStore.roles);
    }
    if (Coupon && (await Coupon.countDocuments()) === 0) {
      await Coupon.create(memoryStore.coupons.map(({ code, discount, active }) => ({ code, discount, active })));
    }
  } catch (err) {
    console.warn("[Admin Seeder Warning]", err.message);
  }
};

async function syncMemoryFromDb() {
  if (!isDbConnected()) return;
  await seedDatabaseIfNeeded();

  try {
    const [dbUsers, dbVendors, dbCategories, dbProducts, dbOrders, dbCoupons, dbReviews, dbAnnouncements, dbSetting, dbRoles] =
      await Promise.all([
        User ? User.find().select("-password").lean().catch(() => null) : null,
        VendorProfile ? VendorProfile.find().populate("vendorId", "FName LName email").lean().catch(() => null) : null,
        Category ? Category.find().lean().catch(() => null) : null,
        Product ? Product.find().lean().catch(() => null) : null,
        Order ? Order.find().lean().catch(() => null) : null,
        Coupon ? Coupon.find().lean().catch(() => null) : null,
        Review ? Review.find().lean().catch(() => null) : null,
        Announcement ? Announcement.find().lean().catch(() => null) : null,
        Setting ? Setting.findOne().lean().catch(() => null) : null,
        Role ? Role.find().lean().catch(() => null) : null
      ]);

    if (dbUsers) {
      memoryStore.users = dbUsers.map((u) => ({
        id: String(u._id),
        name: `${u.FName || ""} ${u.LName || ""}`.trim() || u.email,
        email: u.email,
        role: u.role,
        status: u.status || "active"
      }));
    }
    if (dbVendors && dbVendors.length > 0) {
      memoryStore.vendors = dbVendors.map((v) => ({
        id: String(v._id),
        store: v.storeName,
        owner: v.vendorId ? `${v.vendorId.FName || ""} ${v.vendorId.LName || ""}`.trim() : "Vendor",
        email: v.contactEmail || (v.vendorId ? v.vendorId.email : ""),
        status: v.status || "approved",
        rate: v.commissionRate
      }));
    }
    if (dbCategories) {
      memoryStore.categories = dbCategories.map((c) => c.name);
    }
    if (dbProducts) {
      memoryStore.products = dbProducts.map((p) => ({
        id: String(p._id),
        name: p.name,
        vendorId: p.vendorId ? String(p.vendorId) : "",
        category: p.category,
        price: p.price,
        status: p.status || (p.isActive ? "published" : "rejected"),
        stock: p.stock || 0
      }));
    }
    if (dbOrders) {
      memoryStore.orders = dbOrders.map((o) => ({
        id: o.orderNumber || String(o._id),
        customer: o.customerName || "Customer",
        vendorId: o.items && o.items[0] && o.items[0].vendorId ? String(o.items[0].vendorId) : "",
        amount: o.totalAmount,
        status: o.status || "pending",
        payment: o.paymentStatus || (o.status === "paid" ? "paid" : "pending")
      }));
    }
    if (dbCoupons) {
      memoryStore.coupons.splice(
        0,
        memoryStore.coupons.length,
        ...dbCoupons.map((c) => ({ id: String(c._id), code: c.code, discount: c.discount, active: c.active }))
      );
    }
    if (dbReviews) {
      memoryStore.reviews = dbReviews.map((r) => ({
        id: String(r._id),
        type: r.type,
        from: r.from,
        vendorId: r.vendorId ? String(r.vendorId) : "",
        about: r.about,
        text: r.text,
        status: r.status
      }));
    }
    if (dbAnnouncements) {
      memoryStore.announcements = dbAnnouncements.map((a) => ({
        id: String(a._id),
        title: a.title,
        message: a.message,
        audience: a.audience,
        date: a.date ? a.date.toISOString() : new Date().toISOString()
      }));
    }
    if (dbSetting) {
      memoryStore.settings = {
        name: dbSetting.name,
        email: dbSetting.email,
        vreg: dbSetting.vreg,
        maint: dbSetting.maint
      };
      if (dbSetting.defaultCommissionRate !== undefined) {
        memoryStore.commission = dbSetting.defaultCommissionRate;
      }
    }
    if (dbRoles && dbRoles.length > 0) {
      memoryStore.roles = dbRoles.map((r) => ({
        id: String(r._id),
        name: r.name,
        locked: r.locked,
        perms: r.perms || []
      }));
    }
  } catch (dbErr) {
    console.warn("[MongoDB sync warning]", dbErr.message);
  }
}

// -------------------------------------------------------------
// AUTH CONTROLLERS
// -------------------------------------------------------------
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    let user = null;

    if (isDbConnected() && User) {
      await seedDatabaseIfNeeded();
      user = await User.findOne({ email: cleanEmail });
    }

    if (!user && memoryUsers.has(cleanEmail)) {
      user = memoryUsers.get(cleanEmail);
    }

    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid administrator credentials." });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ success: false, message: "Administrator account is suspended." });
    }

    if (!isAdminRole(user.role)) {
      return res.status(403).json({ success: false, message: "Access restricted to administrators." });
    }

    const match = await bcrypt.compare(password, user.password).catch(() => false);
    if (!match) {
      return res.status(401).json({ success: false, message: "Invalid administrator credentials." });
    }

    const payload = {
      id: user._id || user.id,
      email: user.email,
      role: user.role,
      name: `${user.FName || ""} ${user.LName || ""}`.trim() || user.name || "Administrator"
    };

    const token = signToken(payload, "7d");

    return res.status(200).json({
      success: true,
      message: "Admin authentication successful",
      token,
      user: payload
    });
  } catch (error) {
    console.error("Admin Login Error:", error);
    return res.status(500).json({ success: false, message: "Login failed.", error: error.message });
  }
};

const getAdminProfile = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user
  });
};

const getInitialState = async (req, res) => {
  try {
    await syncMemoryFromDb();
    return res.status(200).json({ success: true, state: memoryStore });
  } catch (error) {
    console.error("Get initial state error:", error);
    return res.status(500).json({ success: false, message: "Failed to load state", error: error.message });
  }
};

const getDashboardSummary = async (req, res) => {
  try {
    await syncMemoryFromDb();
    const revenue = sum(paidOrders());
    const earned = memoryStore.vendors.reduce((s, v) => s + commissionOf(v), 0);
    const pendingVendors = memoryStore.vendors.filter((v) => v.status === "pending").length;
    const pendingProducts = memoryStore.products.filter((p) => p.status === "pending").length;
    const openReviews = memoryStore.reviews.filter((r) => r.status === "open").length;

    const cards = [
      ["Total users", memoryStore.users.length],
      ["Approved vendors", memoryStore.vendors.filter((v) => v.status === "approved").length],
      ["Total orders", memoryStore.orders.length],
      ["Total revenue", Number(revenue.toFixed(2))],
      ["Commission earned", Number(earned.toFixed(2))],
      ["Published products", memoryStore.products.filter((p) => p.status === "published").length]
    ];

    const attention = [
      { count: pendingVendors, text: "vendor application(s) waiting for review", tab: "vendors" },
      { count: pendingProducts, text: "product(s) waiting for approval", tab: "products" },
      { count: openReviews, text: "open review(s) or complaint(s)", tab: "reviews" }
    ].filter((i) => i.count > 0);

    return res.status(200).json({
      success: true,
      data: { cards, attention, revenue, earned }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// USERS MANAGEMENT
// -------------------------------------------------------------
const getUsers = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, users: memoryStore.users });
};

const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!["active", "suspended"].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be 'active' or 'suspended'." });
    }

    const u = memoryStore.users.find((x) => x.id === id);
    if (!u) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    u.status = status;

    if (memoryUsers.has(u.email)) {
      memoryUsers.get(u.email).status = status;
    }

    if (isDbConnected() && User && isValidObjectId(id)) {
      await User.findByIdAndUpdate(id, { status });
    }

    return res.status(200).json({ success: true, message: `User marked as ${status}.`, user: u });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const u = memoryStore.users.find((x) => x.id === id);
    if (!u) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    if (u.role === "Super Admin") {
      return res.status(400).json({ success: false, message: "Super Admin accounts cannot be deleted." });
    }

    memoryStore.users = memoryStore.users.filter((x) => x.id !== id);
    memoryUsers.delete(u.email);

    if (isDbConnected() && User && isValidObjectId(id)) {
      await User.findByIdAndDelete(id);
    }

    return res.status(200).json({ success: true, message: "User deleted." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// VENDORS MANAGEMENT
// -------------------------------------------------------------
const getVendors = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, vendors: memoryStore.vendors });
};

const updateVendorStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ["pending", "approved", "rejected", "suspended"];
    if (!valid.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid vendor status." });
    }

    const v = memoryStore.vendors.find((x) => x.id === id);
    if (!v) {
      return res.status(404).json({ success: false, message: "Vendor not found." });
    }
    v.status = status;

    if (isDbConnected() && VendorProfile && isValidObjectId(id)) {
      await VendorProfile.findByIdAndUpdate(id, { status });
    }

    return res.status(200).json({ success: true, message: `Vendor ${status}.`, vendor: v });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateVendorRate = async (req, res) => {
  try {
    const { id } = req.params;
    const { rate } = req.body;
    const v = memoryStore.vendors.find((x) => x.id === id);
    if (!v) {
      return res.status(404).json({ success: false, message: "Vendor not found." });
    }

    if (rate === "" || rate === null || rate === undefined) {
      v.rate = null;
    } else {
      const n = parseFloat(rate);
      if (isNaN(n) || n < 0 || n > 100) {
        return res.status(400).json({ success: false, message: "Rate must be between 0 and 100." });
      }
      v.rate = n;
    }

    if (isDbConnected() && VendorProfile && isValidObjectId(id)) {
      await VendorProfile.findByIdAndUpdate(id, { commissionRate: v.rate });
    }

    return res.status(200).json({ success: true, message: "Vendor rate updated.", vendor: v });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// PRODUCTS MANAGEMENT
// -------------------------------------------------------------
const getProducts = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, products: memoryStore.products });
};

const updateProductStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ["pending", "published", "rejected"];
    if (!valid.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid product status." });
    }

    const p = memoryStore.products.find((x) => x.id === id);
    if (!p) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    if (status === "published" && p.vendorId) {
      const v = findVendor(p.vendorId);
      if (v && v.status !== "approved") {
        return res.status(400).json({
          success: false,
          message: "Approve the vendor before publishing their products."
        });
      }
    }

    p.status = status;

    if (isDbConnected() && Product && isValidObjectId(id)) {
      await Product.findByIdAndUpdate(id, { status, isActive: status === "published" });
    }

    return res.status(200).json({
      success: true,
      message: status === "published" ? "Product published." : "Product unpublished.",
      product: p
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const p = memoryStore.products.find((x) => x.id === id);
    if (!p) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    memoryStore.products = memoryStore.products.filter((x) => x.id !== id);

    if (isDbConnected() && Product && isValidObjectId(id)) {
      await Product.findByIdAndDelete(id);
    }

    return res.status(200).json({ success: true, message: "Product removed." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// CATEGORIES MANAGEMENT
// -------------------------------------------------------------
const getCategories = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, categories: memoryStore.categories });
};

const addCategory = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    if (!name) {
      return res.status(400).json({ success: false, message: "Enter a category name." });
    }
    if (memoryStore.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      return res.status(400).json({ success: false, message: "That category already exists." });
    }

    memoryStore.categories.push(name);

    if (isDbConnected() && Category) {
      await Category.create({ name });
    }

    return res.status(201).json({ success: true, message: "Category added.", category: name });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    let index = -1;
    let catName = "";

    if (!isNaN(Number(id))) {
      index = Number(id);
      catName = memoryStore.categories[index];
    } else {
      catName = id;
      index = memoryStore.categories.findIndex((c) => c.toLowerCase() === id.toLowerCase());
    }

    if (index === -1 || !catName) {
      return res.status(404).json({ success: false, message: "Category not found." });
    }

    const hasProducts = memoryStore.products.some((p) => p.category.toLowerCase() === catName.toLowerCase());
    if (hasProducts) {
      return res.status(400).json({ success: false, message: "Move or remove products in this category first." });
    }

    memoryStore.categories.splice(index, 1);

    if (isDbConnected() && Category) {
      await Category.findOneAndDelete({ name: catName });
    }

    return res.status(200).json({ success: true, message: "Category removed." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// ORDERS & PAYMENTS
// -------------------------------------------------------------
const getOrders = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, orders: memoryStore.orders });
};

const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status value." });
    }

    const o = memoryStore.orders.find((x) => x.id === id);
    if (!o) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    o.status = status;

    if (isDbConnected() && Order) {
      const query = isValidObjectId(id) ? { $or: [{ orderNumber: id }, { _id: id }] } : { orderNumber: id };
      await Order.findOneAndUpdate(query, { status });
    }

    return res.status(200).json({ success: true, message: "Order status updated.", order: o });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { payment } = req.body;
    if (!["paid", "refunded", "pending"].includes(payment)) {
      return res.status(400).json({ success: false, message: "Invalid payment status." });
    }

    const o = memoryStore.orders.find((x) => x.id === id);
    if (!o) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    o.payment = payment;

    if (isDbConnected() && Order) {
      const query = isValidObjectId(id) ? { $or: [{ orderNumber: id }, { _id: id }] } : { orderNumber: id };
      await Order.findOneAndUpdate(query, { paymentStatus: payment });
    }

    return res.status(200).json({
      success: true,
      message: payment === "refunded" ? "Payment refunded." : "Payment marked as paid.",
      order: o
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// COMMISSION
// -------------------------------------------------------------
const getCommission = async (req, res) => {
  await syncMemoryFromDb();
  const vendors = memoryStore.vendors.map((v) => ({
    id: v.id,
    store: v.store,
    rate: v.rate,
    paidSales: Number(vendorPaid(v.id).toFixed(2)),
    commission: Number(commissionOf(v).toFixed(2))
  }));

  return res.status(200).json({
    success: true,
    defaultCommission: memoryStore.commission,
    vendors
  });
};

const updateDefaultCommission = async (req, res) => {
  try {
    const n = parseFloat(req.body.rate);
    if (isNaN(n) || n < 0 || n > 100) {
      return res.status(400).json({ success: false, message: "Enter a rate between 0 and 100." });
    }

    memoryStore.commission = n;

    if (isDbConnected() && Setting) {
      await Setting.findOneAndUpdate({}, { defaultCommissionRate: n }, { upsert: true });
    }

    return res.status(200).json({ success: true, message: "Commission rate saved.", rate: n });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// COUPONS & PROMOTIONS
// -------------------------------------------------------------
const getCoupons = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, coupons: memoryStore.coupons });
};

const addCoupon = async (req, res) => {
  try {
    const code = (req.body.code || "").trim().toUpperCase().replace(/\s+/g, "");
    const discount = parseFloat(req.body.discount);

    if (!code || isNaN(discount)) {
      return res.status(400).json({ success: false, message: "Fill in all coupon fields." });
    }
    if (discount < 1 || discount > 100) {
      return res.status(400).json({ success: false, message: "Discount must be between 1 and 100." });
    }
    if (memoryStore.coupons.some((c) => c.code === code)) {
      return res.status(400).json({ success: false, message: "That coupon code already exists." });
    }

    let id = uid();
    if (isDbConnected() && Coupon) {
      const created = await Coupon.create({ code, discount, active: true });
      id = String(created._id);
    }

    const newCoupon = { id, code, discount, active: true };
    memoryStore.coupons.push(newCoupon);

    return res.status(201).json({ success: true, message: "Coupon added.", coupon: newCoupon });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const toggleCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    const c = memoryStore.coupons.find((x) => x.id === id);
    if (!c) {
      return res.status(404).json({ success: false, message: "Coupon not found." });
    }
    c.active = !c.active;

    if (isDbConnected() && Coupon && isValidObjectId(id)) {
      await Coupon.findByIdAndUpdate(id, { active: c.active });
    }

    return res.status(200).json({
      success: true,
      message: c.active ? "Coupon enabled." : "Coupon disabled.",
      coupon: c
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    const idx = memoryStore.coupons.findIndex((x) => x.id === id);
    if (idx !== -1) {
      memoryStore.coupons.splice(idx, 1);
    }

    if (isDbConnected() && Coupon && isValidObjectId(id)) {
      await Coupon.findByIdAndDelete(id);
    }

    return res.status(200).json({ success: true, message: "Coupon removed." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// REPORTS & ANALYTICS
// -------------------------------------------------------------
const getReports = async (req, res) => {
  try {
    await syncMemoryFromDb();
    const revenue = sum(paidOrders());
    const earned = memoryStore.vendors.reduce((s, v) => s + commissionOf(v), 0);
    const avg = paidOrders().length ? revenue / paidOrders().length : 0;

    const cards = [
      ["Total revenue", Number(revenue.toFixed(2))],
      ["Commission earned", Number(earned.toFixed(2))],
      ["Orders", memoryStore.orders.length],
      ["Avg. paid order", Number(avg.toFixed(2))]
    ];

    const total = memoryStore.orders.length;
    const statusBars = ORDER_STATUSES.map((s) => {
      const n = memoryStore.orders.filter((o) => o.status === s).length;
      const pct = total ? Math.round((n / total) * 100) : 0;
      return { status: s, count: n, percentage: pct };
    });

    const topVendors = memoryStore.vendors
      .map((v) => ({
        store: v.store,
        count: memoryStore.orders.filter((o) => o.vendorId === v.id).length,
        sales: Number(vendorPaid(v.id).toFixed(2))
      }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      data: { cards, statusBars, topVendors }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// REVIEWS & COMPLAINTS
// -------------------------------------------------------------
const getReviews = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, reviews: memoryStore.reviews });
};

const updateReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!["open", "resolved", "removed"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid review status." });
    }

    const r = memoryStore.reviews.find((x) => x.id === id);
    if (!r) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }
    r.status = status;

    if (isDbConnected() && Review && isValidObjectId(id)) {
      await Review.findByIdAndUpdate(id, { status });
    }

    return res.status(200).json({ success: true, message: "Review updated.", review: r });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const addReview = async (req, res) => {
  try {
    const { type, from, about, text, vendorId } = req.body;
    if (!from || !text) {
      return res.status(400).json({ success: false, message: "From and text are required." });
    }

    let id = uid();
    if (isDbConnected() && Review) {
      const created = await Review.create({
        type: type || "Review",
        from,
        about: about || "",
        ...(isValidObjectId(vendorId) ? { vendorId } : {}),
        text,
        status: "open"
      });
      id = String(created._id);
    }

    const newRev = {
      id,
      type: type || "Review",
      from,
      about: about || "",
      vendorId: vendorId || "",
      text,
      status: "open",
      createdAt: new Date().toISOString()
    };
    memoryStore.reviews.unshift(newRev);

    return res.status(201).json({ success: true, message: "Review added.", review: newRev });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// ANNOUNCEMENTS
// -------------------------------------------------------------
const getAnnouncements = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, announcements: memoryStore.announcements });
};

const addAnnouncement = async (req, res) => {
  try {
    const title = (req.body.title || "").trim();
    const message = (req.body.message || "").trim();
    const audience = req.body.audience || "Everyone";

    if (!title || !message) {
      return res.status(400).json({ success: false, message: "Add a title and a message." });
    }

    const date = new Date().toISOString();
    let id = uid();

    if (isDbConnected() && Announcement) {
      const created = await Announcement.create({ title, message, audience, date });
      id = String(created._id);
    }

    const newAnn = { id, title, message, audience, date };
    memoryStore.announcements.unshift(newAnn);

    return res.status(201).json({ success: true, message: "Announcement sent.", announcement: newAnn });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    memoryStore.announcements = memoryStore.announcements.filter((x) => x.id !== id);

    if (isDbConnected() && Announcement && isValidObjectId(id)) {
      await Announcement.findByIdAndDelete(id);
    }

    return res.status(200).json({ success: true, message: "Announcement deleted." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// SYSTEM SETTINGS
// -------------------------------------------------------------
const getSettings = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({
    success: true,
    settings: memoryStore.settings,
    commission: memoryStore.commission
  });
};

const updateSettings = async (req, res) => {
  try {
    const { name, email, vreg, maint } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Enter a site name." });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ success: false, message: "Enter a valid support email." });
    }

    memoryStore.settings = {
      name: name.trim(),
      email: email.trim(),
      vreg: vreg || "open",
      maint: maint || "off"
    };

    if (isDbConnected() && Setting) {
      await Setting.findOneAndUpdate({}, memoryStore.settings, { upsert: true });
    }

    return res.status(200).json({ success: true, message: "Settings saved.", settings: memoryStore.settings });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// -------------------------------------------------------------
// ROLES & PERMISSIONS
// -------------------------------------------------------------
const getRoles = async (req, res) => {
  await syncMemoryFromDb();
  return res.status(200).json({ success: true, roles: memoryStore.roles, allPermissions: PERMS });
};

const addRole = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    if (!name) {
      return res.status(400).json({ success: false, message: "Enter a role name." });
    }
    if (memoryStore.roles.some((r) => r.name.toLowerCase() === name.toLowerCase())) {
      return res.status(400).json({ success: false, message: "That role already exists." });
    }

    let id = uid();
    if (isDbConnected() && Role) {
      const created = await Role.create({ name, locked: false, perms: [] });
      id = String(created._id);
    }

    const newRole = { id, name, locked: false, perms: [] };
    memoryStore.roles.push(newRole);

    return res.status(201).json({ success: true, message: "Role added.", role: newRole });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const deleteRole = async (req, res) => {
  try {
    const { id } = req.params;
    const r = memoryStore.roles.find((x) => x.id === id);
    if (!r || r.locked) {
      return res.status(400).json({ success: false, message: "Cannot delete a locked or non-existent role." });
    }

    memoryStore.roles = memoryStore.roles.filter((x) => x.id !== id);

    if (isDbConnected() && Role && isValidObjectId(id)) {
      await Role.findByIdAndDelete(id);
    }

    return res.status(200).json({ success: true, message: "Role deleted." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const updateRolePermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { perm, enabled, perms } = req.body;
    const r = memoryStore.roles.find((x) => x.id === id);
    if (!r) {
      return res.status(404).json({ success: false, message: "Role not found." });
    }
    if (r.locked) {
      return res.status(400).json({ success: false, message: "Permissions for locked role cannot be modified." });
    }

    if (Array.isArray(perms)) {
      r.perms = perms;
    } else if (perm) {
      r.perms = r.perms.filter((p) => p !== perm);
      if (enabled) r.perms.push(perm);
    }

    if (isDbConnected() && Role && isValidObjectId(id)) {
      await Role.findByIdAndUpdate(id, { perms: r.perms });
    }

    return res.status(200).json({ success: true, message: "Permissions updated.", role: r });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  adminLogin,
  getAdminProfile,
  getInitialState,
  getDashboardSummary,
  getUsers,
  updateUserStatus,
  deleteUser,
  getVendors,
  updateVendorStatus,
  updateVendorRate,
  getProducts,
  updateProductStatus,
  deleteProduct,
  getCategories,
  addCategory,
  deleteCategory,
  getOrders,
  updateOrderStatus,
  updatePaymentStatus,
  getCommission,
  updateDefaultCommission,
  getCoupons,
  addCoupon,
  toggleCoupon,
  deleteCoupon,
  getReports,
  getReviews,
  updateReviewStatus,
  addReview,
  getAnnouncements,
  addAnnouncement,
  deleteAnnouncement,
  getSettings,
  updateSettings,
  getRoles,
  addRole,
  deleteRole,
  updateRolePermissions
};
