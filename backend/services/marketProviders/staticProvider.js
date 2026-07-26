"use strict";

const marketPrices = require("../../data/market-prices.json");

/**
 * Returns market pricing stored in the local JSON file.
 *
 * This provider acts as the fallback provider while real
 * external integrations are still being developed.
 */
async function searchStaticProvider(sku) {
  const results = marketPrices[sku];

  if (!Array.isArray(results)) {
    return [];
  }

  return results.map((result) => ({
    seller: result.seller,
    price: result.price,
    stock: result.stock ?? null,
    url: result.url ?? null,
    provider: "static"
  }));
}

module.exports = {
  searchStaticProvider
};