"use strict";

const express = require("express");
const cors = require("cors");

const skuRoutes = require("./routes/skuRoutes");

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors());
app.use(express.json());

/**
 * SKU routes:
 *
 * GET /api/sku/:sku
 * GET /api/intelligence/:sku
 */
app.use("/api", skuRoutes);

/**
 * Health endpoint.
 */
app.get("/api/health", (req, res) => {
  return res.json({
    status: "ok",
    service: "SKU Lens API",
    timestamp: new Date().toISOString()
  });
});

/**
 * Handle unknown API routes.
 */
app.use((req, res) => {
  return res.status(404).json({
    found: false,
    message: "Route not found"
  });
});

app.listen(PORT, () => {
  console.log(
    `SKU Lens backend running on http://localhost:${PORT}`
  );
});