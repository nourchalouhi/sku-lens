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
   *
   * We require:
   * - 4 to 40 characters
   * - letters and numbers
   * - optional hyphens, underscores, dots or slashes
   * - at least one letter
   * - at least one number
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

    // Avoid reading an entire table, page or large container.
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

  function createTooltip() {
    tooltip = document.createElement("div");
    tooltip.id = "sku-lens-tooltip";

    Object.assign(tooltip.style, {
      position: "fixed",
      display: "none",
      width: "330px",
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

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function formatMoney(value) {
    if (typeof value !== "number") {
      return "Not available";
    }

    return new Intl.NumberFormat("en-AU", {
      style: "currency",
      currency: "AUD"
    }).format(value);
  }

  function positionTooltip(mouseX, mouseY) {
    const spacing = 16;
    const tooltipWidth = 330;
    const estimatedHeight = 230;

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

  function showProductTooltip(product, mouseX, mouseY) {
    const safeSku = escapeHtml(product.sku);
    const safeName = escapeHtml(product.name || "Unknown product");
    const safeBrand = escapeHtml(product.brand || "Unknown");
    const safeSource = escapeHtml(product.source || "Unknown");
    const safeUrl = escapeHtml(product.url || "");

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
          Match found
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
            Test list price
          </div>
          <div style="margin-top:2px; font-weight:700;">
            ${formatMoney(product.listPrice)}
          </div>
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
          No internal match
        </span>
      </div>

      <div style="margin-top:12px; color:#4b5563;">
        This SKU is not yet stored in the SKU Lens database.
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

  function getCachedProduct(sku) {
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

    return cached.product;
  }

  function cacheProduct(sku, product) {
    skuCache.set(sku, {
      product,
      timestamp: Date.now()
    });
  }

  async function lookupSku(sku) {
    const cachedProduct = getCachedProduct(sku);

    if (cachedProduct !== undefined) {
      return cachedProduct;
    }

    activeRequestController?.abort();
    activeRequestController = new AbortController();

    const response = await fetch(
      `${API_BASE_URL}/api/sku/${encodeURIComponent(sku)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json"
        },
        signal: activeRequestController.signal
      }
    );

    if (response.status === 404) {
      cacheProduct(sku, null);
      return null;
    }

    if (!response.ok) {
      throw new Error(`SKU lookup failed: ${response.status}`);
    }

    const product = await response.json();
    cacheProduct(sku, product);

    return product;
  }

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
      const product = await lookupSku(sku);

      // Ignore stale responses if the user moved to another SKU.
      if (currentTarget !== element || currentSku !== sku) {
        return;
      }

      if (product?.found) {
        showProductTooltip(product, mouseX, mouseY);
      } else {
        showNotFoundTooltip(sku, mouseX, mouseY);
      }
    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }

      console.error("SKU Lens lookup error:", error);
      hideTooltip();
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
        tooltip.contains(nextElement)
      ) {
        return;
      }

      if (currentTarget === element) {
        setTimeout(() => {
          if (!tooltip.matches(":hover")) {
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