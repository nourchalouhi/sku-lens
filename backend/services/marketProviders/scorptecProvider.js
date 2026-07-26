"use strict";

/**
 * Mock Scorptec provider.
 *
 * Later, this function can call a Scorptec search page,
 * API or scraping service.
 */
async function searchScorptec(sku) {
  const mockProducts = {
    "P65095-B21": {
      seller: "Scorptec",
      price: 214900,
      stock: "In stock",
      url: "https://www.scorptec.com.au"
    }
  };

  const product = mockProducts[sku];

  if (!product) {
    return [];
  }

  return [
    {
      ...product,
      provider: "scorptec"
    }
  ];
}

module.exports = {
  searchScorptec
};