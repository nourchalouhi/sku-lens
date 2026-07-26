# SKU Lens — Copilot Instructions

## Project Overview

SKU Lens is a browser extension paired with a Node.js/Express backend that detects product SKUs on web pages and displays real-time pricing intelligence via interactive hover tooltips.

**Architecture**: Client-server model where the browser extension handles UI and SKU detection, while the backend provides REST API endpoints that return product information and market pricing data.

## Build & Development Commands

```bash
# Start the backend API server (port 5050)
npm start

# Start with auto-reload on file changes
npm run dev

# No test or linting commands are currently configured
```

## High-Level Architecture

### Backend (Node.js + Express)
Located in `/backend/`:

- **server.js**: Main entry point. Contains the Express app setup, all route handlers, and core business logic.
- **data/**: JSON files storing product catalog and market pricing (products.json, market-prices.json).
- **routes/, controllers/, services/, utils/**: Directory structure exists but most are empty stubs; logic is currently in server.js.

**Core API Endpoint**:
- `GET /api/intelligence/:sku` — Returns product details and market pricing for a given SKU.
- `GET /api/health` — Health check endpoint.

### Frontend (Browser Extension)
Located in `/extension/`:

- **manifest.json**: Extension configuration (manifest v3, runs on all HTTP/HTTPS pages, calls backend on localhost:5050).
- **content.js**: Detects SKUs via mouseover events, fetches product intelligence from backend, renders tooltip UI with price information.

### Data Flow
```
User hovers over text on webpage
  ↓
content.js extracts potential SKU
  ↓
Check in-memory cache (10-minute TTL)
  ↓
If not cached: fetch /api/intelligence/:sku
  ↓
Backend searches products.json + market-prices.json
  ↓
Returns product metadata and market price summary
  ↓
Render tooltip with brand, list price, market pricing (low/avg/high)
```

## Key Conventions

### SKU Normalization
Both backend and frontend use the same normalization pattern:

```javascript
function normaliseSku(value) {
  return value
    .trim()
    .replace(/[–—]/g, "-")  // Convert smart dashes to hyphen
    .replace(/\s+/g, "")    // Remove all whitespace
    .toUpperCase();         // Standard uppercase
}
```

This ensures `" p65095–b21 "` becomes `P65095-B21`.

### Frontend Conventions

- **SKU Detection**: Text must be 4-40 characters, contain at least one letter and one number, match `/^[A-Z0-9._/#-]+$/`.
- **Hover Delay**: 500ms delay before showing tooltip (prevents tooltip spam).
- **Client Caching**: 10-minute TTL for SKU lookups stored in a Map. Cache is checked before making API calls.
- **Currency Formatting**: Australian locale (`en-AU`) with AUD symbol, always 2 decimal places.
- **HTML Safety**: Product data is HTML-escaped before rendering in the DOM.
- **Tooltip Positioning**: Adjusts tooltip position to stay within the viewport; defaults to bottom-right of cursor, repositions left/up if needed.

### Backend Conventions

- **Port**: 5050 (hardcoded in server.js).
- **API Responses**: SKU intelligence endpoint returns:
  ```json
  {
    "sku": "P65095-B21",
    "found": true,
    "product": { "name", "brand", "listPrice", "source", "url" },
    "market": { "lowestPrice", "averagePrice", "highestPrice", "resultCount", "results" }
  }
  ```
- **SKU Lookup**: Searches product data using the normalized SKU as a key lookup in products.json.
- **Market Pricing**: Filters for valid prices (non-negative numbers), calculates min/avg/max, includes result count.

### Data Structure

**products.json** format:
```json
{
  "SKU_CODE": {
    "name": "Product name",
    "brand": "Brand name",
    "listPrice": 12345.67,
    "source": "Source name",
    "url": "https://..."
  }
}
```

**market-prices.json** format:
```json
{
  "SKU_CODE": [
    { "price": 1000 },
    { "price": 1100 }
  ]
}
```

## Current Development Notes

- Controllers, routes, services, and utils directories are structured but empty; all logic currently resides in server.js.
- No automated tests are in place.
- No linting or code formatting is configured.
- Backend runs in a single Node.js process (not cluster-based or multi-process).
- CORS is enabled for all origins (necessary for localhost extension testing).
- Error handling in the extension gracefully displays error messages in the tooltip if the backend is unreachable.

## Testing the Extension

1. Start the backend: `npm run dev`
2. Open `/test/index.html` in a browser (or use any page with text containing SKU-like patterns).
3. Load the extension from `/extension` as an unpacked extension in Chrome.
4. Hover over SKU text to see the tooltip.

## Environment

The project uses `dotenv` to load environment variables from a `.env` file. While not currently used, it is designed to store future secrets such as API keys, database connection strings, and authentication credentials.

## Important: Security Considerations

The extension communicates with the backend only over `http://localhost:5050`. This is intended for development. **Production deployments must**:
- Move backend to a secure remote server with HTTPS.
- Implement proper authentication and authorization for the API.
- Never expose sensitive credentials in the browser extension.
- Update the extension's host permissions to restrict communication to the production backend origin.
