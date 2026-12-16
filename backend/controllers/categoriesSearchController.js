const Category = require("../model/categories");
const { isDbConnected, escapeRegex } = require("../config/security");

const getCategories = async (req, res) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({ count: 0, categories: [] });
    }
    const categories = await Category.find().sort({ name: 1 }).lean();
    return res.status(200).json({
      count: categories.length,
      categories
    });
  } catch (err) {
    return res.status(500).json({
      error: err.message,
      message: "Failed to get categories"
    });
  }
};

const searchCategories = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || !String(q).trim()) {
      return res.status(400).json({
        success: false,
        message: "Search query is required"
      });
    }

    const safe = escapeRegex(String(q).trim().slice(0, 100));
    const categories = await Category.find({
      name: {
        $regex: safe,
        $options: "i"
      }
    }).sort({ name: 1 }).lean();

    return res.status(200).json({
      count: categories.length,
      categories
    });
  } catch (err) {
    return res.status(500).json({
      message: "Categories search failed",
      error: err.message
    });
  }
};

module.exports = {
  getCategories,
  searchCategories
};
