"use strict";

async function fetchText(url, options = {}) {
  const controller = new AbortController();

  const timeoutMs = options.timeoutMs || 10000;

  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 SKU-Lens/0.4",
        Accept: "text/html,application/xhtml+xml",
        ...options.headers
      },
      signal: controller.signal,
      redirect: "follow"
    });

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status} ${response.statusText}`
      );
    }

    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  fetchText
};