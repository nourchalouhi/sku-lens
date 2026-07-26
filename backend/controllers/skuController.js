"use strict";

const products = require("../data/products.json");

const {
  getMarketIntelligence
} = require("../services/marketService");

/**
 * Convert user-entered SKU text into a consistent format.
 *
 * Example:
 * " p65095–b21 " becomes "P65095-B21"
 */
function normaliseSku(value) {
  return String(value ?? "")
    .trim()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, "")
    .toUpperCase();
}

/**
 * GET /api/sku/:sku
 *
 * Returns basic product information.
 */
function getSku(req, res) {
  const sku = normaliseSku(req.params.sku);
  const product = products[sku];

  if (!product) {
    return res.status(404).json({
      sku,
      found: false,
      message: "SKU not found"
    });
  }

  return res.json({
    sku,
    found: true,
    ...product
  });
}

/**
 * GET /api/intelligence/:sku
 *
 * Returns product information and market-price intelligence.
 */
async function getSkuIntelligence(req, res) {
  try {
    const sku = normaliseSku(req.params.sku);
    const product = products[sku];

    const market = await getMarketIntelligence(sku);

    if (!product && market.resultCount === 0) {
      return res.status(404).json({
        sku,
        found: false,
        message: "No product intelligence found"
      });
    }

    return res.json({
      sku,
      found: true,

      product: product
        ? {
            sku,
            ...product
          }
        : null,

      market
    });
  } catch (error) {
    console.error(
      `Unable to retrieve intelligence for SKU ${req.params.sku}:`,
      error
    );

    return res.status(500).json({
      found: false,
      message: "Unable to retrieve SKU intelligence"
    });
  }
}

module.exports = {
  getSku,
  getSkuIntelligence
};