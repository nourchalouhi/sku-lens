"use strict";

const cheerio = require("cheerio");

function loadHtml(html) {
  return cheerio.load(html);
}

function cleanText(value) {
  if (!value) {
    return "";
  }

  return value
    .replace(/\s+/g, " ")
    .trim();
}

function parsePrice(value) {
  if (!value) {
    return null;
  }

  const cleaned = value
    .replace(/,/g, "")
    .replace(/[^0-9.]/g, "");

  const price = Number(cleaned);

  if (!Number.isFinite(price)) {
    return null;
  }

  return price;
}

module.exports = {
  loadHtml,
  cleanText,
  parsePrice
};