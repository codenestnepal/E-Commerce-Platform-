const express = require("express");
const router = express.Router();
const {
  getProducts,
  getProductById,
  getFeaturedProducts
} = require("../controllers/productController");

router.get("/", getProducts);
router.get("/:id", getProductById);
router.get("/featured", getFeaturedProducts);

module.exports = router;
