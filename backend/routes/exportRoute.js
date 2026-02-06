const express = require("express");
const router = express.Router();
const {exportAsDocument} = require("../controller/exportController");
const {protect} = require("../middlewares/authMiddleware");

//router.get("/:id/pdf", protect, exportAsPDF);
router.get("/:id/doc", protect, exportAsDocument);

module.exports = router;