"use strict";

/**
 * Mock Mwave provider.
 *
 * Later, this function can be replaced with a real API
 * request or webpage parser.
 */
async function searchMwave(sku) {
  const mockProducts = {
    "P65095-B21": {
      seller: "Mwave",
      price: 218500,
      stock: "Available",
      url: "https://www.mwave.com.au"
    }
  };

  const product = mockProducts[sku];

  if (!product) {
    return [];
  }

  return [
    {
      ...product,
      provider: "mwave"
    }
  ];
}

module.exports = {
  searchMwave
};