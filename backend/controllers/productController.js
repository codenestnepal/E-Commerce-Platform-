const { isDbConnected, isValidObjectId, escapeRegex } = require("../config/security");
const { defaultCatalog } = require("../config/demoStore");

let Product;
try {
  Product = require("../model/product");
} catch (e) {
  Product = null;
}

const seedProductsIfEmpty = async () => {
  if (!isDbConnected() || !Product) return;
  try {
    const count = await Product.countDocuments();
    if (count === 0) {
      await Product.insertMany(
        defaultCatalog.map((p) => ({
          name: p.name,
          category: p.category,
          price: p.price,
          stock: p.stock,
          description: p.description,
          images: p.images,
          vendorName: p.vendorName,
          status: "published",
          isActive: true
        }))
      );
      console.log("[Product Seeder] Successfully seeded initial store catalog into MongoDB");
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

    // Fallback in-memory catalog
    let list = defaultCatalog.slice();

    if (category && category.toLowerCase() !== "all") {
      list = list.filter((p) => p.category.toLowerCase() === String(category).toLowerCase());
    }

    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }

    if (minPrice !== undefined && !isNaN(Number(minPrice))) {
      list = list.filter((p) => p.price >= Number(minPrice));
    }
    if (maxPrice !== undefined && !isNaN(Number(maxPrice))) {
      list = list.filter((p) => p.price <= Number(maxPrice));
    }

    if (sort === "price-low") list.sort((a, b) => a.price - b.price);
    else if (sort === "price-high") list.sort((a, b) => b.price - a.price);
    else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));

    return res.status(200).json({
      success: true,
      count: list.length,
      total: list.length,
      page: 1,
      pages: 1,
      products: list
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

    const found = defaultCatalog.find(
      (p) =>
        p._id === id ||
        p.id === id ||
        p.name.toLowerCase() === id.toLowerCase() ||
        encodeURIComponent(p.name).toLowerCase() === id.toLowerCase()
    );

    if (!found) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    return res.status(200).json({ success: true, product: found });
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
    return res.status(200).json({ success: true, products: defaultCatalog.slice(0, 8) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getProducts,
  getProductById,
  getFeaturedProducts
};
