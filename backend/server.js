const express = require("express");
const cors = require("cors");

const products = require("./data/products.json");
const marketPrices = require("./data/market-prices.json");

const app = express();
const PORT = 5050;

app.use(cors());
app.use(express.json());

/**
 * Convert user-entered SKU text into a consistent format.
 *
 * Example:
 * " p65095–b21 " becomes "P65095-B21"
 */
function normaliseSku(value) {
  return value
    .trim()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, "")
    .toUpperCase();
}

/**
 * Calculate the lowest, average and highest market price.
 */
function calculatePriceSummary(prices) {
  if (!Array.isArray(prices) || prices.length === 0) {
    return {
      lowestPrice: null,
      averagePrice: null,
      highestPrice: null,
      resultCount: 0
    };
  }

  const validPrices = prices
    .map((result) => result.price)
    .filter((price) => typeof price === "number" && price >= 0);

  if (validPrices.length === 0) {
    return {
      lowestPrice: null,
      averagePrice: null,
      highestPrice: null,
      resultCount: 0
    };
  }

  const total = validPrices.reduce((sum, price) => {
    return sum + price;
  }, 0);

  return {
    lowestPrice: Math.min(...validPrices),
    averagePrice: total / validPrices.length,
    highestPrice: Math.max(...validPrices),
    resultCount: validPrices.length
  };
}

/**
 * Existing basic product endpoint.
 */
app.get("/api/sku/:sku", (req, res) => {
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
});

/**
 * New SKU intelligence endpoint.
 *
 * Combines product data and market-price information
 * into one response for the browser extension.
 */
app.get("/api/intelligence/:sku", (req, res) => {
  const sku = normaliseSku(req.params.sku);

  const product = products[sku];
  const results = marketPrices[sku] || [];

  if (!product && results.length === 0) {
    return res.status(404).json({
      sku,
      found: false,
      message: "No product intelligence found"
    });
  }

  const priceSummary = calculatePriceSummary(results);

  return res.json({
    sku,
    found: true,

    product: product
      ? {
          sku,
          ...product
        }
      : null,

    market: {
      ...priceSummary,
      results
    }
  });
});

/**
 * Health endpoint.
 *
 * This provides a simple way to confirm that the backend
 * is running without performing a SKU search.
 */
app.get("/api/health", (req, res) => {
  return res.json({
    status: "ok",
    service: "SKU Lens API",
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`SKU Lens backend running on http://localhost:${PORT}`);
});