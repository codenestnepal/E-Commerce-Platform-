const bcrypt = require("bcrypt");

function hashDemo(plain) {
  return bcrypt.hashSync(plain, 10);
}

const isProduction = process.env.NODE_ENV === "production";

// Minimal in-memory user store only for development auth fallback when DB is offline.
// In production, this must not be used - the app requires a MongoDB connection.
const memoryUsers = new Map();

if (!isProduction) {
  const adminPass = process.env.ADMIN_DEMO_PASSWORD;
  const vendorPass = process.env.VENDOR_DEMO_PASSWORD || "vendor123";
  const userPass = process.env.USER_DEMO_PASSWORD || "user123";

  const seedUsers = [
    {
      _id: "usr_admin_001",
      FName: "Platform",
      LName: "Admin",
      email: "admin@nile.com",
      password: adminHash || (adminPass ? hashDemo(adminPass) : ""),
      role: "Super Admin",
      status: "active",
      verified: true
    },
    {
      _id: "usr_vnd_pat",
      FName: "Pat",
      LName: "Smith",
      email: "pat@mail.com",
      password: adminHash || hashDemo(vendorPass),
      role: "vendor",
      status: "active",
      verified: true
    },
    {
      _id: "usr_vnd_sau",
      FName: "Sau",
      LName: "Rivera",
      email: "sau@mail.com",
      password: adminHash || hashDemo(vendorPass),
      role: "vendor",
      status: "active",
      verified: true
    },
    {
      _id: "usr_cust_elena",
      FName: "Elena",
      LName: "Vance",
      email: "elena@customer.com",
      password: adminHash || hashDemo(userPass),
      role: "user",
      status: "active",
      verified: true
    },
    {
      _id: "usr_cust_marcus",
      FName: "Marcus",
      LName: "Brody",
      email: "marcus@customer.com",
      password: adminHash || hashDemo(userPass),
      role: "user",
      status: "active",
      verified: true
    }
  ];

  for (const u of seedUsers) {
    memoryUsers.set(u.email, u);
  }
}

// Default categories - these are seed data only. In production, categories
// should be managed through the Admin Portal and persisted in MongoDB.
const defaultCategories = [
  "Electronics",
  "Fashion",
  "Home & Living",
  "Beauty",
  "Sports",
  "Kids"
];

module.exports = {
  memoryUsers,
  defaultCategories,
  findMemoryUserById: (id) => {
    for (const user of memoryUsers.values()) {
      if (String(user._id) === String(id)) {
        return user;
      }
    }
    return null;
  }
};