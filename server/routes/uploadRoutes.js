const express = require("express");
const router = express.Router();
const uploadController = require("../controllers/uploadController");

router.post("/", uploadController.uploadImage);
router.get("/:filename", uploadController.getImage);

module.exports = router;