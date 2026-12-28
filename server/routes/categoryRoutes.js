const express = require("express");
const router = express.Router();
const { getCategories, createCategory } = require("../controllers/categoriesController");
const adminAuth = require("../middleware/adminAuth");

router.get("/", getCategories);
router.post("/", adminAuth, createCategory);

module.exports = router;