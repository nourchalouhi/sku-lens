(() => {
  "use strict";

  const API_BASE_URL = "http://localhost:5050";
  const HOVER_DELAY_MS = 500;
  const CACHE_DURATION_MS = 10 * 60 * 1000;

  let tooltip = null;
  let hoverTimer = null;
  let currentTarget = null;
  let currentSku = null;
  let activeRequestController = null;

  const skuCache = new Map();

  /**
   * Converts text into a consistent SKU format.
   *
   * Examples:
   * " p65095-b21 " -> "P65095-B21"
   * "P65095–B21"   -> "P65095-B21"
   */
  function normaliseSku(value) {
    return value
      .trim()
      .replace(/[–—]/g, "-")
      .replace(/\s+/g, "")
      .toUpperCase();
  }

  /**
   * Determines whether text looks like a product SKU.
   */
  function looksLikeSku(value) {
    if (!value || value.length < 4 || value.length > 40) {
      return false;
    }

    const allowedCharacters = /^[A-Z0-9._/#-]+$/;
    const containsLetter = /[A-Z]/;
    const containsNumber = /[0-9]/;

    return (
      allowedCharacters.test(value) &&
      containsLetter.test(value) &&
      containsNumber.test(value)
    );
  }

  /**
   * Extracts a likely SKU from the hovered element.
   */
  function extractSkuFromElement(element) {
    if (!(element instanceof HTMLElement)) {
      return null;
    }

    if (element.closest("#sku-lens-tooltip")) {
      return null;
    }

    const rawText =
      element.getAttribute("data-sku") ||
      element.innerText ||
      element.textContent ||
      "";

    const cleanedText = rawText.trim();

    if (!cleanedText || cleanedText.length > 100) {
      return null;
    }

    const tokens = cleanedText.split(/\s+/);

    for (const token of tokens) {
      const sku = normaliseSku(token);

      if (looksLikeSku(sku)) {
        return sku;
      }
    }

    return null;
  }

  /**
   * Creates the tooltip element once and adds it to the page.
   */
  function createTooltip() {
    tooltip = document.createElement("div");
    tooltip.id = "sku-lens-tooltip";

    Object.assign(tooltip.style, {
      position: "fixed",
      display: "none",
      width: "360px",
      padding: "14px",
      background: "#ffffff",
      color: "#111827",
      border: "1px solid #e5e7eb",
      borderRadius: "12px",
      boxShadow: "0 16px 40px rgba(0, 0, 0, 0.18)",
      fontFamily:
        "-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif",
      fontSize: "13px",
      lineHeight: "1.5",
      zIndex: "2147483647",
      boxSizing: "border-box",
      pointerEvents: "auto"
    });

    tooltip.addEventListener("mouseenter", () => {
      clearTimeout(hoverTimer);
    });

    tooltip.addEventListener("mouseleave", hideTooltip);

    document.documentElement.appendChild(tooltip);
  }

  /**
   * Prevents product data from being interpreted as HTML.
   */
  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  /**
   * Formats a number as Australian currency.
   */
  function formatMoney(value) {
    if (typeof value !== "number") {
      return "Not available";
    }

    return new Intl.NumberFormat("en-AU", {
      style: "currency",
      currency: "AUD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }

  /**
   * Positions the tooltip near the mouse without allowing it
   * to leave the visible browser window.
   */
  function positionTooltip(mouseX, mouseY) {
    const spacing = 16;
    const tooltipWidth = 360;
    const estimatedHeight = 420;

    let left = mouseX + spacing;
    let top = mouseY + spacing;

    if (left + tooltipWidth > window.innerWidth) {
      left = mouseX - tooltipWidth - spacing;
    }

    if (top + estimatedHeight > window.innerHeight) {
      top = window.innerHeight - estimatedHeight - spacing;
    }

    tooltip.style.left = `${Math.max(spacing, left)}px`;
    tooltip.style.top = `${Math.max(spacing, top)}px`;
  }

  /**
   * Displays a temporary loading state while the API request runs.
   */
  function showLoadingTooltip(sku, mouseX, mouseY) {
    tooltip.innerHTML = `
      <div style="
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
      ">
        <strong style="font-size:15px;">
          ${escapeHtml(sku)}
        </strong>

        <span style="
          padding:3px 8px;
          border-radius:999px;
          background:#f3f4f6;
          color:#6b7280;
          font-size:11px;
        ">
          SKU Lens
        </span>
      </div>

      <div style="margin-top:12px; color:#6b7280;">
        Searching product intelligence…
      </div>
    `;

    positionTooltip(mouseX, mouseY);
    tooltip.style.display = "block";
  }

  /**
   * Displays product and market pricing intelligence.
   */
  function showProductTooltip(intelligence, mouseX, mouseY) {
    const product = intelligence.product;
    const market = intelligence.market;

    const safeSku = escapeHtml(intelligence.sku);
    const safeName = escapeHtml(
      product?.name || "Product details unavailable"
    );
    const safeBrand = escapeHtml(product?.brand || "Unknown");
    const safeSource = escapeHtml(product?.source || "Unknown");
    const safeUrl = escapeHtml(product?.url || "");

    tooltip.innerHTML = `
      <div style="
        display:flex;
        align-items:flex-start;
        justify-content:space-between;
        gap:12px;
      ">
        <div>
          <div style="
            color:#6b7280;
            font-size:11px;
            text-transform:uppercase;
            letter-spacing:0.08em;
          ">
            Product SKU
          </div>

          <strong style="
            display:block;
            margin-top:2px;
            font-size:16px;
          ">
            ${safeSku}
          </strong>
        </div>

        <span style="
          padding:3px 8px;
          border-radius:999px;
          background:#ecfdf5;
          color:#047857;
          font-size:11px;
          font-weight:600;
        ">
          Intelligence found
        </span>
      </div>

      <div style="
        margin-top:12px;
        font-size:14px;
        font-weight:600;
      ">
        ${safeName}
      </div>

      <div style="
        display:grid;
        grid-template-columns:1fr 1fr;
        gap:10px;
        margin-top:14px;
      ">
        <div style="
          padding:10px;
          border-radius:9px;
          background:#f9fafb;
        ">
          <div style="color:#6b7280; font-size:11px;">
            Brand
          </div>

          <div style="margin-top:2px; font-weight:600;">
            ${safeBrand}
          </div>
        </div>

        <div style="
          padding:10px;
          border-radius:9px;
          background:#f9fafb;
        ">
          <div style="color:#6b7280; font-size:11px;">
            List price
          </div>

          <div style="margin-top:2px; font-weight:700;">
            ${formatMoney(product?.listPrice)}
          </div>
        </div>
      </div>

      <div style="
        margin-top:14px;
        padding-top:12px;
        border-top:1px solid #e5e7eb;
      ">
        <div style="
          font-size:11px;
          color:#6b7280;
          text-transform:uppercase;
          letter-spacing:0.08em;
          margin-bottom:8px;
        ">
          Market pricing
        </div>

        <div style="
          display:grid;
          grid-template-columns:1fr 1fr 1fr;
          gap:8px;
        ">
          <div style="
            padding:9px;
            border-radius:9px;
            background:#f9fafb;
          ">
            <div style="color:#6b7280; font-size:10px;">
              Lowest
            </div>

            <div style="
              margin-top:3px;
              font-size:12px;
              font-weight:700;
            ">
              ${formatMoney(market?.lowestPrice)}
            </div>
          </div>

          <div style="
            padding:9px;
            border-radius:9px;
            background:#f9fafb;
          ">
            <div style="color:#6b7280; font-size:10px;">
              Average
            </div>

            <div style="
              margin-top:3px;
              font-size:12px;
              font-weight:700;
            ">
              ${formatMoney(market?.averagePrice)}
            </div>
          </div>

          <div style="
            padding:9px;
            border-radius:9px;
            background:#f9fafb;
          ">
            <div style="color:#6b7280; font-size:10px;">
              Highest
            </div>

            <div style="
              margin-top:3px;
              font-size:12px;
              font-weight:700;
            ">
              ${formatMoney(market?.highestPrice)}
            </div>
          </div>
        </div>

        <div style="
          margin-top:8px;
          color:#6b7280;
          font-size:11px;
        ">
          Based on ${market?.resultCount || 0} market result(s)
        </div>
      </div>

      <div style="
        margin-top:12px;
        color:#6b7280;
        font-size:12px;
      ">
        Source: ${safeSource}
      </div>

      ${
        safeUrl
          ? `
            <a
              href="${safeUrl}"
              target="_blank"
              rel="noopener noreferrer"
              style="
                display:inline-block;
                margin-top:12px;
                color:#2563eb;
                font-weight:600;
                text-decoration:none;
              "
            >
              Open product page →
            </a>
          `
          : ""
      }
    `;

    positionTooltip(mouseX, mouseY);
    tooltip.style.display = "block";
  }

  /**
   * Displays a message when no product intelligence is found.
   */
  function showNotFoundTooltip(sku, mouseX, mouseY) {
    const encodedSku = encodeURIComponent(sku);
    const safeSku = escapeHtml(sku);

    tooltip.innerHTML = `
      <div style="
        display:flex;
        align-items:flex-start;
        justify-content:space-between;
        gap:12px;
      ">
        <div>
          <div style="color:#6b7280; font-size:11px;">
            PRODUCT SKU
          </div>

          <strong style="
            display:block;
            margin-top:2px;
            font-size:16px;
          ">
            ${safeSku}
          </strong>
        </div>

        <span style="
          padding:3px 8px;
          border-radius:999px;
          background:#fff7ed;
          color:#c2410c;
          font-size:11px;
          font-weight:600;
        ">
          No match
        </span>
      </div>

      <div style="margin-top:12px; color:#4b5563;">
        No product intelligence was found for this SKU.
      </div>

      <a
        href="https://www.google.com/search?q=${encodedSku}"
        target="_blank"
        rel="noopener noreferrer"
        style="
          display:inline-block;
          margin-top:12px;
          color:#2563eb;
          font-weight:600;
          text-decoration:none;
        "
      >
        Search this SKU online →
      </a>
    `;

    positionTooltip(mouseX, mouseY);
    tooltip.style.display = "block";
  }

  /**
   * Hides the tooltip and cancels the active API request.
   */
  function hideTooltip() {
    clearTimeout(hoverTimer);

    if (tooltip) {
      tooltip.style.display = "none";
    }

    currentTarget = null;
    currentSku = null;

    if (activeRequestController) {
      activeRequestController.abort();
      activeRequestController = null;
    }
  }

  /**
   * Returns cached SKU intelligence when it is still valid.
   */
  function getCachedIntelligence(sku) {
    const cached = skuCache.get(sku);

    if (!cached) {
      return undefined;
    }

    const isExpired =
      Date.now() - cached.timestamp > CACHE_DURATION_MS;

    if (isExpired) {
      skuCache.delete(sku);
      return undefined;
    }

    return cached.intelligence;
  }

  /**
   * Stores SKU intelligence in memory.
   */
  function cacheIntelligence(sku, intelligence) {
    skuCache.set(sku, {
      intelligence,
      timestamp: Date.now()
    });
  }

  /**
   * Requests SKU intelligence from the backend.
   */
  async function lookupSku(sku) {
    const cachedIntelligence = getCachedIntelligence(sku);

    if (cachedIntelligence !== undefined) {
      return cachedIntelligence;
    }

    activeRequestController?.abort();
    activeRequestController = new AbortController();

    const response = await fetch(
      `${API_BASE_URL}/api/intelligence/${encodeURIComponent(sku)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json"
        },
        signal: activeRequestController.signal
      }
    );

    if (response.status === 404) {
      cacheIntelligence(sku, null);
      return null;
    }

    if (!response.ok) {
      throw new Error(
        `SKU intelligence lookup failed: ${response.status}`
      );
    }

    const intelligence = await response.json();

    cacheIntelligence(sku, intelligence);

    return intelligence;
  }

  /**
   * Handles a valid SKU hover.
   */
  async function handleSkuHover(element, event) {
    const sku = extractSkuFromElement(element);

    if (!sku) {
      return;
    }

    currentTarget = element;
    currentSku = sku;

    const mouseX = event.clientX;
    const mouseY = event.clientY;

    showLoadingTooltip(sku, mouseX, mouseY);

    try {
      const intelligence = await lookupSku(sku);

      if (currentTarget !== element || currentSku !== sku) {
        return;
      }

      if (intelligence?.found) {
        showProductTooltip(intelligence, mouseX, mouseY);
      } else {
        showNotFoundTooltip(sku, mouseX, mouseY);
      }
    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }

      console.error("SKU Lens lookup error:", error);

      tooltip.innerHTML = `
        <strong>SKU Lens error</strong>

        <div style="margin-top:8px; color:#6b7280;">
          The backend could not be reached.
        </div>
      `;

      positionTooltip(mouseX, mouseY);
      tooltip.style.display = "block";
    } finally {
      activeRequestController = null;
    }
  }

  document.addEventListener(
    "mouseover",
    (event) => {
      const element = event.target;

      if (!(element instanceof HTMLElement)) {
        return;
      }

      if (element.closest("#sku-lens-tooltip")) {
        return;
      }

      clearTimeout(hoverTimer);

      hoverTimer = setTimeout(() => {
        handleSkuHover(element, event);
      }, HOVER_DELAY_MS);
    },
    true
  );

  document.addEventListener(
    "mouseout",
    (event) => {
      const element = event.target;

      if (!(element instanceof HTMLElement)) {
        return;
      }

      clearTimeout(hoverTimer);

      const nextElement = event.relatedTarget;

      if (
        nextElement instanceof Node &&
        tooltip?.contains(nextElement)
      ) {
        return;
      }

      if (currentTarget === element) {
        setTimeout(() => {
          if (!tooltip?.matches(":hover")) {
            hideTooltip();
          }
        }, 150);
      }
    },
    true
  );

  createTooltip();

  console.log("SKU Lens hover detection is active.");
})();