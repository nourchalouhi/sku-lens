"use strict";

const {
  fetchText
} = require("../backend/services/httpClient");

async function run() {
  try {
    const html = await fetchText(
      "https://example.com"
    );

    console.log("Request successful");
    console.log("HTML length:", html.length);
    console.log(html.slice(0, 200));
  } catch (error) {
    console.error(
      "Request failed:",
      error.message
    );
  }
}

run();