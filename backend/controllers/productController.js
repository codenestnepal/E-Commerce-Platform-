const { isDbConnected, isValidObjectId, escapeRegex } = require("../config/security");

let Product;
try {
  Product = require("../model/product");
} catch (e) {
  Product = null;
}

/**
 * Seed products into MongoDB only if the database is connected and the
 * product catalog is empty. This should not be needed in production if
 * data has been properly seeded via the Admin Portal or migration scripts.
 */
const seedProductsIfEmpty = async () => {
  if (!isDbConnected() || !Product) return;
  try {
    const count = await Product.countDocuments();
    if (count === 0) {
      console.warn("[Product Seeder] Product catalog is empty and DB is connected. " +
        "Seed the database using the Admin Portal or seed script.");
      // Do not insert default catalog automatically in production.
      // In development, you can manually populate via /api/admin/state or seed scripts.
    }
  } catch (err) {
    console.warn("[Product Seeder Warning]", err.message);
  }
};

const getProducts = async (req, res) => {
  try {
    await seedProductsIfEmpty();

    const { category, search, sort, minPrice, maxPrice, page = 1, limit = 40 } = req.query;
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 40));

    if (isDbConnected() && Product) {
      const query = { isActive: true, status: "published" };

      if (category && category.toLowerCase() !== "all") {
        query.category = { $regex: new RegExp(`^${escapeRegex(category)}$`, "i") };
      }

      if (search) {
        const safeSearch = escapeRegex(String(search).slice(0, 100));
        query.$or = [
          { name: { $regex: safeSearch, $options: "i" } },
          { description: { $regex: safeSearch, $options: "i" } },
          { category: { $regex: safeSearch, $options: "i" } }
        ];
      }

      if (minPrice !== undefined || maxPrice !== undefined) {
        query.price = {};
        if (minPrice !== undefined && !isNaN(Number(minPrice))) query.price.$gte = Number(minPrice);
        if (maxPrice !== undefined && !isNaN(Number(maxPrice))) query.price.$lte = Number(maxPrice);
        if (Object.keys(query.price).length === 0) delete query.price;
      }

      let sortOption = { createdAt: -1 };
      if (sort === "price-low") sortOption = { price: 1 };
      else if (sort === "price-high") sortOption = { price: -1 };
      else if (sort === "name") sortOption = { name: 1 };

      const skip = (safePage - 1) * safeLimit;
      const [products, total] = await Promise.all([
        Product.find(query).sort(sortOption).skip(skip).limit(safeLimit).lean(),
        Product.countDocuments(query)
      ]);

      return res.status(200).json({
        success: true,
        count: products.length,
        total,
        page: safePage,
        pages: Math.ceil(total / safeLimit),
        products
      });
    }

    // No DB available - return empty but structured response
    // (Frontend should handle this gracefully and show appropriate messaging)
    return res.status(200).json({
      success: true,
      count: 0,
      total: 0,
      page: safePage,
      pages: 0,
      products: []
    });
  } catch (error) {
    console.error("Get products error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch products", error: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbConnected() && Product) {
      let product = null;
      if (isValidObjectId(id)) {
        product = await Product.findOne({ _id: id, isActive: true, status: "published" }).lean();
      }
      if (!product) {
        product = await Product.findOne({
          name: { $regex: new RegExp(`^${escapeRegex(id)}$`, "i") },
          isActive: true,
          status: "published"
        }).lean();
      }

      if (product) {
        return res.status(200).json({ success: true, product });
      }
    }

    // Product not found in DB - this is a legitimate 404, not a fallback to demo data
    return res.status(404).json({ success: false, message: "Product not found." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const getFeaturedProducts = async (req, res) => {
  try {
    if (isDbConnected() && Product) {
      const products = await Product.find({ isActive: true, status: "published" }).limit(8).lean();
      return res.status(200).json({ success: true, products });
    }
    // No DB - return empty; frontend should show appropriate message
    return res.status(200).json({ success: true, products: [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getProducts,
  getProductById,
  getFeaturedProducts
};