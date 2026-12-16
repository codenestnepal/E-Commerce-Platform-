const express = require("express");
const router = express.Router();
const adminAuth = require("../middleware/adminAuth");
const { getCategories, createCategory } = require("../controllers/categoriesController");

router.get("/", getCategories);
router.post("/", adminAuth, createCategory);

module.exports = router;
