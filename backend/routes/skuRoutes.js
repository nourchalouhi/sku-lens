"use strict";

const express = require("express");

const {
  getSku,
  getSkuIntelligence
} = require("../controllers/skuController");

const router = express.Router();

router.get("/sku/:sku", getSku);
router.get("/intelligence/:sku", getSkuIntelligence);

module.exports = router;