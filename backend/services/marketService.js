"use strict";

const {
  searchStaticProvider
} = require("./marketProviders/staticProvider");

const {
  searchScorptec
} = require("./marketProviders/scorptecProvider");

const {
  searchMwave
} = require("./marketProviders/mwaveProvider");

/**
 * Safely executes a provider.
 *
 * If one provider fails, the other providers can still return
 * pricing results.
 */
async function runProvider(providerName, providerFunction, sku) {
  try {
    const results = await providerFunction(sku);

    if (!Array.isArray(results)) {
      return [];
    }

    return results;
  } catch (error) {
    console.error(
      `Market provider "${providerName}" failed for SKU ${sku}:`,
      error.message
    );

    return [];
  }
}

/**
 * Removes duplicate market results.
 *
 * A duplicate is currently defined as the same seller and price.
 */
function removeDuplicateResults(results) {
  const uniqueResults = new Map();

  for (const result of results) {
    const key = `${result.seller}-${result.price}`;

    if (!uniqueResults.has(key)) {
      uniqueResults.set(key, result);
    }
  }

  return Array.from(uniqueResults.values());
}

/**
 * Calculates the lowest, average and highest market prices.
 */
function calculateMarketStatistics(results) {
  const validPrices = results
    .map((result) => result.price)
    .filter(
      (price) =>
        typeof price === "number" &&
        Number.isFinite(price) &&
        price >= 0
    );

  if (validPrices.length === 0) {
    return {
      lowestPrice: null,
      averagePrice: null,
      highestPrice: null,
      resultCount: 0
    };
  }

  const lowestPrice = Math.min(...validPrices);
  const highestPrice = Math.max(...validPrices);

  const totalPrice = validPrices.reduce(
    (total, price) => total + price,
    0
  );

  const averagePrice = totalPrice / validPrices.length;

  return {
    lowestPrice,
    averagePrice,
    highestPrice,
    resultCount: validPrices.length
  };
}

/**
 * Searches every registered market provider.
 */
async function getMarketIntelligence(sku) {
  const providerRequests = [
    runProvider(
      "static",
      searchStaticProvider,
      sku
    ),
    runProvider(
      "scorptec",
      searchScorptec,
      sku
    ),
    runProvider(
      "mwave",
      searchMwave,
      sku
    )
  ];

  const providerResults = await Promise.all(providerRequests);

  const combinedResults = providerResults.flat();

  const uniqueResults = removeDuplicateResults(combinedResults);

  const statistics = calculateMarketStatistics(uniqueResults);

  return {
    ...statistics,
    results: uniqueResults
  };
}

module.exports = {
  getMarketIntelligence,
  calculateMarketStatistics,
  removeDuplicateResults
};