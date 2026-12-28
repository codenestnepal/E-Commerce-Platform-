#!/usr/bin/env node
// Nile E-Commerce Platform - Setup and Verification Script
// This verifies the configuration and code structure

const fs = require('fs');
const path = require('path');

const BASE_DIR = '/home/sau/CodeNestNepal/Nile/E-Commerce-Platform-';

console.log('='.repeat(60));
console.log('NILE E-COMMERCE PLATFORM - SETUP VERIFICATION');
console.log('='.repeat(60));

let allGood = true;

// 1. Check .env files
console.log('\n--- .ENV CONFIGURATION ---');

const serverEnv = fs.existsSync(path.join(BASE_DIR, 'server/.env'));
const clientEnv = fs.existsSync(path.join(BASE_DIR, 'client/.env'));

console.log(`Server .env: ${serverEnv ? '✅ EXISTS' : '❌ MISSING'}`);
console.log(`Client .env: ${clientEnv ? '✅ EXISTS' : '❌ MISSING'}`);

if (serverEnv) {
  const envContent = fs.readFileSync(path.join(BASE_DIR, 'server/.env'), 'utf-8');
  const hasMongo = envContent.includes('MONGO_URI');
  const hasJWT = envContent.includes('JWT_SECRET');
  const hasRazorpay = envContent.includes('RAZORPAY_KEY_ID');
  const hasEmail = envContent.includes('EMAIL_USER');
  console.log(`  MONGO_URI: ${hasMongo ? '✅' : '❌'}`);
  console.log(`  JWT_SECRET: ${hasJWT ? '✅' : '❌'} (REQUIRED for production)`);
  console.log(`  RAZORPAY_KEY_ID: ${hasRazorpay ? '✅' : '❌'}`);
  console.log(`  EMAIL_USER: ${hasEmail ? '✅' : '❌'}`);
  
  if (!hasMongo) console.log('  ⚠️  MONGO_URI missing - MongoDB connection will fail');
  if (!hasJWT) console.log('  ⚠️  JWT_SECRET missing - JWT generation will fail in production');
}

if (clientEnv) {
  const envContent = fs.readFileSync(path.join(BASE_DIR, 'client/.env'), 'utf-8');
  console.log(`VITE_API_BASE_URL: ${envContent.includes('http') ? '✅' : '❌'}`);
}

// 2. Check server structure
console.log('\n--- SERVER STRUCTURE ---');

const requiredFiles = [
  'app.js', 'package.json', 'config/db.js', 'config/security.js',
  'models/User.js', 'models/Product.js', 'models/Order.js',
  'models/Cart.js', 'models/Wishlist.js', 'models/Categories.js',
  'models/VendorProfile.js', 'models/Review.js', 'models/Coupon.js',
  'models/Role.js', 'models/Setting.js',
  'controllers/authController.js', 'controllers/productController.js',
  'controllers/orderController.js', 'controllers/cartController.js',
  'controllers/paymentController.js', 'controllers/categoriesController.js',
  'controllers/categoriesSearchController.js', 'controllers/couponController.js',
  'controllers/newsletterController.js', 'controllers/settingController.js',
  'middleware/auth.js', 'middleware/adminAuth.js', 'middleware/vendorAuth.js',
  'middleware/errorMiddleware.js', 'routes/authRoutes.js', 'routes/productRoutes.js',
  'routes/orderRoutes.js', 'routes/cartRoutes.js', 'routes/wishlistRouter.js',
  'routes/categoryRoutes.js', 'routes/categorySearchRoutes.js',
  'routes/searchRoutes.js', 'routes/adminRoutes.js', 'routes/vendorRoutes.js',
  'routes/paymentRoutes.js', 'routes/contact.js', 'routes/newsletterRoutes.js',
  'routes/couponRoutes.js', 'routes/settingRoutes.js', 'routes/uploadRoutes.js',
  'utils/errorResponse.js', 'utils/sendEmail.js', 'validators/index.js'
];

const serverDir = path.join(BASE_DIR, 'server');
const serverFiles = fs.readdirSync(serverDir, { recursive: true }).map(f => f.replace(serverDir + '/', ''));

requiredFiles.forEach(file => {
  const exists = serverFiles.includes(file);
  if (!exists) {
    console.log(`❌ MISSING: server/${file}`);
    allGood = false;
  }
});

console.log(`Server files check: ${allGood ? '✅ ALL PRESENT' : '❌ SOME MISSING'}`);

// 3. Check client structure
console.log('\n--- CLIENT STRUCTURE ---');

const clientDir = path.join(BASE_DIR, 'client');
const clientSrc = path.join(clientDir, 'src');
const requiredClientDirs = ['App.jsx', 'context', 'components', 'pages', 'vite.config.js'];
const clientFiles = fs.readdirSync(clientSrc, { recursive: true }).map(f => f.replace(clientSrc + '/', ''));

let clientGood = true;
requiredClientDirs.forEach(d => {
  const exists = clientFiles.includes(d);
  if (!exists) {
    console.log(`❌ MISSING: ${d}`);
    clientGood = false;
  }
});

console.log(`Client structure: ${clientGood ? '✅ ALL PRESENT' : '❌ SOME MISSING'}`);

// 4. Check key code patterns
console.log('\n--- CODE PATTERNS ---');

const checkPattern = (file, pattern) => {
  try {
    const content = fs.readFileSync(path.join(BASE_DIR, file), 'utf-8');
    return content.includes(pattern);
  } catch {
    return false;
  }
};

const patterns = [
  ['server/controllers/authController.js', 'bcrypt.hash'],
  ['server/controllers/authController.js', 'findOne'],
  ['server/controllers/productController.js', 'isDbConnected'],
  ['server/controllers/orderController.js', 'resolveCatalogProduct'],
  ['server/controllers/cartController.js', 'isDbConnected'],
  ['server/middleware/adminAuth.js', 'ADMIN_ROLES'],
  ['server/middleware/vendorAuth.js', 'VENDOR_ROLES'],
  ['server/middleware/auth.js', 'ensureAuthenticated'],
  ['server/routes/paymentRoutes.js', 'verifyRazorpaySignature'],
  ['server/controllers/paymentController.js', 'verifyRazorpaySignature'],
  ['server/models/User.js', 'role:'],
  ['server/models/Product.js', 'vendorId'],
  ['server/.env', 'MONGO_URI'],
  ['server/.env', 'JWT_SECRET'],
  ['client/src/context/NileContext.jsx', 'NileContext'],
  ['client/src/App.jsx', 'Router'],
  ['client/src/main.jsx', 'createRoot'],
  ['client/vite.config.js', 'vite'],
];

patterns.forEach(([file, pattern]) => {
  const found = checkPattern(file, pattern);
  if (!found) {
    console.log(`⚠️  Pattern not found: ${file} -> ${pattern}`);
    allGood = false;
  }
});

console.log(`Code pattern verification: ${allGood ? '✅ GOOD' : '⚠️  SOME MISSING'}`);

// 5. Summary
console.log('\n' + '='.repeat(60));
console.log('VERIFICATION SUMMARY');
console.log('='.repeat(60));

const totalChecks = 3; // env, structure, patterns
let passed = 0;

if (serverEnv) passed++;
if (clientEnv) passed++;
// structure check
const structurePass = serverFiles.length > 20; // rough check
if (structurePass) passed++;
if (allGood) passed++;

const totalPossible = 4; // simplified
const percentage = (passed / totalPossible * 100).toFixed(0);

console.log(`Checks passed: ${passed}/4`);
console.log(`Completion: ${percentage}%`);
console.log('');

if (percentage >= 80) {
  console.log('✅ Nile E-Commerce Platform is PROPERLY CONFIGURED');
  console.log('   Ready for MongoDB connection and startup');
} else {
  console.log('⚠️  Nile E-Commerce Platform needs attention');
  console.log('   Review the missing items above');
}

console.log('');
console.log('NEXT STEPS:');
console.log('1. Install Node.js dependencies: cd server && npm install');
console.log('2. Install frontend dependencies: cd client && npm install');
console.log('3. Start MongoDB: mongod --dbpath ./data');
console.log('4. Start backend: node app.js');
console.log('5. Start frontend: cd client && npm run dev');
console.log('6. Test at: http://localhost:5173');
console.log('='.repeat(60));