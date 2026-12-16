const bcrypt = require("bcrypt");

function hashDemo(plain) {
  return bcrypt.hashSync(plain, 10);
}

const isProduction = process.env.NODE_ENV === "production";

const memoryUsers = new Map();

if (!isProduction) {
  const adminHash = hashDemo(process.env.ADMIN_DEMO_PASSWORD || "Admin@123");
  const vendorHash = hashDemo("vendor123");
  const userHash = hashDemo("user123");

  const seedUsers = [
    {
      _id: "usr_admin_001",
      FName: "Platform",
      LName: "Admin",
      email: "admin@nile.com",
      password: adminHash,
      role: "Super Admin",
      status: "active",
      verified: true
    },
    {
      _id: "usr_vnd_pat",
      FName: "Pat",
      LName: "Smith",
      email: "pat@mail.com",
      password: adminHash,
      role: "vendor",
      status: "active",
      verified: true
    },
    {
      _id: "usr_vnd_sau",
      FName: "Sau",
      LName: "Rivera",
      email: "sau@mail.com",
      password: adminHash,
      role: "vendor",
      status: "active",
      verified: true
    },
    {
      _id: "usr_vnd_001",
      FName: "Global",
      LName: "Supplier",
      email: "vendor@nile.com",
      password: vendorHash,
      role: "vendor",
      status: "active",
      verified: true
    },
    {
      _id: "usr_cust_elena",
      FName: "Elena",
      LName: "Vance",
      email: "elena@customer.com",
      password: adminHash,
      role: "user",
      status: "active",
      verified: true
    },
    {
      _id: "usr_cust_marcus",
      FName: "Marcus",
      LName: "Brody",
      email: "marcus@customer.com",
      password: userHash,
      role: "user",
      status: "active",
      verified: true
    },
    {
      _id: "usr_demo_001",
      FName: "Alex",
      LName: "Mercer",
      email: "user@example.com",
      password: userHash,
      role: "user",
      status: "active",
      verified: true
    }
  ];

  for (const u of seedUsers) {
    memoryUsers.set(u.email, u);
  }
}

const defaultCatalog = [
  {
    _id: "p1",
    id: "p1",
    name: "Smartphone Pro Max",
    category: "Electronics",
    price: 899.99,
    stock: 45,
    description: "Flagship smartphone featuring an ultra-clear 120Hz OLED display, high-capacity 5000mAh battery, and triple-lens 108MP camera array.",
    images: ["https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_tech",
    vendorName: "Tech Extreme",
    status: "published",
    isActive: true,
    rating: 4.8,
    reviewsCount: 142
  },
  {
    _id: "p2",
    id: "p2",
    name: "Ultra-Slim 15\" Laptop",
    category: "Electronics",
    price: 1199.00,
    stock: 28,
    description: "High-performance laptop powered by an advanced octa-core processor, 16GB unified RAM, and 512GB ultra-fast NVMe storage in an aerospace aluminum chassis.",
    images: ["https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_tech",
    vendorName: "Tech Extreme",
    status: "published",
    isActive: true,
    rating: 4.9,
    reviewsCount: 89
  },
  {
    _id: "p3",
    id: "p3",
    name: "Wireless ANC Headphones",
    category: "Electronics",
    price: 199.50,
    stock: 80,
    description: "Industry-leading active noise canceling headphones with 40-hour continuous battery life, deep bass drivers, and plush memory foam ear cushions.",
    images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_tech",
    vendorName: "Tech Extreme",
    status: "published",
    isActive: true,
    rating: 4.7,
    reviewsCount: 310
  },
  {
    _id: "p4",
    id: "p4",
    name: "Fitness Smart Watch",
    category: "Electronics",
    price: 149.99,
    stock: 65,
    description: "Waterproof smartwatch tracking continuous heart rate, SpO2, sleep patterns, and 50+ athletic modes with customizable HD faces.",
    images: ["https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_tech",
    vendorName: "Tech Extreme",
    status: "published",
    isActive: true,
    rating: 4.6,
    reviewsCount: 95
  },
  {
    _id: "p5",
    id: "p5",
    name: "Classic Denim Jacket",
    category: "Fashion",
    price: 79.00,
    stock: 50,
    description: "Timeless trucker-style denim jacket crafted from 100% durable organic cotton with vintage stone-wash finish.",
    images: ["https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_fashion",
    vendorName: "Urban Trends",
    status: "published",
    isActive: true,
    rating: 4.5,
    reviewsCount: 64
  },
  {
    _id: "p6",
    id: "p6",
    name: "Minimalist Cotton T-Shirt",
    category: "Fashion",
    price: 24.99,
    stock: 150,
    description: "Ultra-breathable combed cotton crewneck t-shirt pre-shrunk for an enduring comfortable fit.",
    images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_fashion",
    vendorName: "Urban Trends",
    status: "published",
    isActive: true,
    rating: 4.4,
    reviewsCount: 120
  },
  {
    _id: "p7",
    id: "p7",
    name: "Slim Fit Stretch Jeans",
    category: "Fashion",
    price: 59.90,
    stock: 90,
    description: "Contemporary slim-cut denim jeans blended with 2% elastane for maximum comfort and freedom of movement.",
    images: ["https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_fashion",
    vendorName: "Urban Trends",
    status: "published",
    isActive: true,
    rating: 4.6,
    reviewsCount: 78
  },
  {
    _id: "p8",
    id: "p8",
    name: "Sport Running Sneakers",
    category: "Fashion",
    price: 89.99,
    stock: 60,
    description: "Lightweight cushioned running shoes with high-traction rubber soles and breathable mesh weave.",
    images: ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_fashion",
    vendorName: "Urban Trends",
    status: "published",
    isActive: true,
    rating: 4.9,
    reviewsCount: 230
  },
  {
    _id: "p9",
    id: "p9",
    name: "Modern Nordic Sofa",
    category: "Home & Living",
    price: 649.00,
    stock: 12,
    description: "Scandinavian-inspired 3-seater sofa upholstered in spill-resistant textured linen with solid oak tapered legs.",
    images: ["https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_cookie",
    vendorName: "Nordic Home",
    status: "published",
    isActive: true,
    rating: 4.8,
    reviewsCount: 42
  },
  {
    _id: "p10",
    id: "p10",
    name: "Ergonomic Desk Chair",
    category: "Home & Living",
    price: 229.50,
    stock: 35,
    description: "Adjustable lumbar-support desk chair with breathable mesh backrest, pneumatic height control, and 3D armrests.",
    images: ["https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_cookie",
    vendorName: "Nordic Home",
    status: "published",
    isActive: true,
    rating: 4.7,
    reviewsCount: 88
  },
  {
    _id: "p11",
    id: "p11",
    name: "Luxury Skincare Set",
    category: "Beauty",
    price: 68.00,
    stock: 75,
    description: "Four-step daily skincare routine including gentle botanical cleanser, antioxidant toner, hyaluronic serum, and hydrating cream.",
    images: ["https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_cookie",
    vendorName: "Glow Naturals",
    status: "published",
    isActive: true,
    rating: 4.9,
    reviewsCount: 156
  },
  {
    _id: "p12",
    id: "p12",
    name: "Non-Slip Yoga Mat & Strap",
    category: "Sports",
    price: 34.99,
    stock: 110,
    description: "Eco-friendly 6mm high-density TPE yoga and fitness mat with dual-textured grip and carrying harness.",
    images: ["https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=600&q=85"],
    vendorId: "v_tech",
    vendorName: "FitLife Equipment",
    status: "published",
    isActive: true,
    rating: 4.7,
    reviewsCount: 92
  }
];

const memoryCoupons = [
  { id: "cp_1", code: "WELCOME10", discount: 10, active: true },
  { id: "cp_2", code: "NILEMEGA20", discount: 20, active: true },
  { id: "cp_3", code: "SUMMER25", discount: 25, active: true },
  { id: "cp_4", code: "FLASH50", discount: 50, active: false }
];

const memoryOrders = [];

function findMemoryUserById(id) {
  for (const user of memoryUsers.values()) {
    if (String(user._id) === String(id)) {
      return user;
    }
  }
  return null;
}

module.exports = {
  memoryUsers,
  defaultCatalog,
  memoryCoupons,
  memoryOrders,
  findMemoryUserById
};
