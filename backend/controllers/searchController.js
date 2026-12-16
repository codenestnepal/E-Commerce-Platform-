const Product = require("../model/product");
const { isDbConnected, escapeRegex } = require("../config/security");
const { defaultCatalog } = require("../config/demoStore");

const searchProducts = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || !String(q).trim()) {
      return res.status(400).json({
        success: false,
        message: "Search query is required"
      });
    }

    const raw = String(q).trim().slice(0, 100);

    if (isDbConnected()) {
      const safe = escapeRegex(raw);
      const products = await Product.find({
        isActive: true,
        status: "published",
        $or: [
          { name: { $regex: safe, $options: "i" } },
          { category: { $regex: safe, $options: "i" } }
        ]
      }).limit(10).lean();

      return res.status(200).json(products);
    }

    const lower = raw.toLowerCase();
    const products = defaultCatalog
      .filter((p) => p.name.toLowerCase().includes(lower) || p.category.toLowerCase().includes(lower))
      .slice(0, 10);

    return res.status(200).json(products);
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Search failed",
      error: err.message
    });
  }
};

module.exports = {
  searchProducts
};
