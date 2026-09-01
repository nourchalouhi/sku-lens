SKU Lens — Development Journal (Day 1)

Today I began building the foundation of SKU Lens, a browser-based sales intelligence platform designed to assist IT resellers and sales engineers by providing real-time product intelligence when hovering over a SKU. Rather than being a simple browser extension, the long-term vision is to create a secure software platform that aggregates product information, online market pricing, internal quote history, supplier pricing, and AI-driven pricing recommendations into a single interface.

The architecture was intentionally designed using a client-server model rather than embedding all functionality within the browser extension. This separation is important from both a software engineering and security perspective. The browser extension will eventually become the presentation layer (front end), responsible only for detecting SKUs on web pages and displaying information to the user. All sensitive operations—including supplier authentication, API integrations, database access, historical pricing, and business logic—will be handled by a dedicated backend server. This architecture follows common enterprise software design principles by separating concerns, improving maintainability, and preventing sensitive credentials from ever being exposed within the browser.

⸻

Project Structure

The project was organised into two primary components:

sku-lens/
│
├── backend/
│
├── extension/
│
├── package.json
│
└── node_modules/

Each directory has a specific responsibility.

The backend represents the application’s processing layer. It is responsible for exposing REST API endpoints, communicating with future databases and supplier APIs, performing pricing calculations, and returning structured JSON responses to the extension.

The extension will eventually contain the browser extension itself, including the content scripts that execute inside webpages, detect SKUs, communicate with the backend API, and render the interactive hover card interface.

⸻

Initialising the Node.js Project

The project was initialised using Node.js and npm.

npm init -y

Running this command generated a package.json file.

The package.json acts as the central configuration file for a Node.js application. It stores metadata about the project, defines project dependencies, specifies executable scripts, and allows npm to manage installed packages.

⸻

Installing Dependencies

Several packages were installed to create the backend server.

npm install express cors dotenv

along with

npm install --save-dev nodemon

Each package serves a specific purpose.

Express

Express is a lightweight web application framework for Node.js.

Its role is to create the backend API server that listens for incoming HTTP requests.

For example:

GET /api/sku/P65095-B21

Express receives this request, processes it, and returns a JSON response containing product information.

⸻

CORS

CORS (Cross-Origin Resource Sharing) allows different applications running on different origins to communicate securely.

In this project:

Chrome Extension
↓
http://localhost:5050

are considered different origins.

Without CORS, modern browsers would block the extension from accessing the backend API due to the browser’s same-origin security policy.

⸻

dotenv

dotenv is a configuration package used to load environment variables from a .env file.

Although it is not yet being used, it will later store confidential information such as:

* Supplier API keys
* Database connection strings
* Authentication secrets
* Azure credentials
* Google Search API keys

Using environment variables prevents sensitive credentials from being committed to source control and follows standard security practices.

⸻

Nodemon

Nodemon improves the development workflow.

Normally, every code modification requires manually restarting the server.

Nodemon continuously monitors project files for changes and automatically restarts the backend whenever code is saved.

Instead of repeatedly running:

node backend/server.js

the application can simply be started once using:

npm run dev

allowing the server to reload automatically after each modification.

⸻

Building the First REST API

The first backend service was implemented in server.js.

The server exposes a REST endpoint:

GET /api/sku/:sku

The :sku portion is known as a route parameter.

For example,

/api/sku/P65095-B21

passes the SKU

P65095-B21

to the server.

The server then performs a lookup and returns structured JSON.

This establishes the first communication layer between future browser clients and the backend application.

⸻

Temporary Data Storage

Rather than introducing a database immediately, a temporary JSON file named:

products.json

was created.

This functions as a lightweight mock database during early development.

When a request is received:

GET /api/sku/P65095-B21

the backend:

1. Reads the JSON object.
2. Searches for the requested SKU.
3. Returns the associated product information.

Using a JSON file allows rapid prototyping before introducing database complexity.

⸻

Understanding JSON Responses

The backend currently returns responses such as:

{
  "sku": "P65095-B21",
  "found": true,
  "name": "HPE ProLiant DL360 Gen12",
  "brand": "HPE",
  "listPrice": 216000,
  "source": "Internal test price list",
  "url": "https://www.hpe.com"
}

JSON (JavaScript Object Notation) is the industry standard format for exchanging structured data between applications. Almost every modern web API communicates using JSON because it is lightweight, human-readable, and easily parsed by programming languages.

⸻

Current System Architecture

At the end of today’s work, the system architecture is:

User
        │
        ▼
Browser
        │
        ▼
HTTP GET Request
        │
        ▼
Express Server (Node.js)
        │
        ▼
products.json
        │
        ▼
JSON Response
        │
        ▼
Browser

Although the application currently uses static test data, the communication pipeline is functioning correctly.

⸻

Why This Architecture Matters

It may seem simpler to store pricing data directly inside the browser extension, but that approach would create significant limitations and security risks. Browser extensions are inherently client-side applications, meaning any embedded credentials, API keys, or proprietary pricing logic could potentially be inspected by end users.

By introducing a dedicated backend from the outset, SKU Lens follows a more scalable and secure architecture. The extension becomes a lightweight client responsible only for detecting SKUs and displaying information, while the backend acts as the trusted processing layer that securely communicates with databases, supplier APIs, and future AI services. This separation also makes the platform easier to extend over time, allowing new data sources, business rules, and integrations to be added without requiring changes to the browser extension itself.

⸻

Next Development Phase

The next milestone is to implement the browser extension. The extension will execute as a content script within supported webpages, identify SKU text as the user hovers over it, send the detected SKU to the backend API, and render a professional hover card containing product intelligence. Initially this card will display information from the temporary JSON dataset, but it is designed to evolve into a rich interface incorporating live market pricing, internal quote history, supplier availability, pricing trends, and AI-generated sales recommendations.



══════════════════════════════════════════════════════════════════════

SKU Lens — Development Journal (Day 2)

Today I developed the first working browser-extension interface for SKU Lens and connected it to the Node.js backend. This transformed the project from a standalone API into an interactive client-server application capable of recognising product SKUs on webpages and displaying product intelligence directly beside the user’s cursor.

The primary objective was to establish the complete communication flow between a webpage, the Chrome extension, and the Express backend.

The resulting application flow became:

Webpage
        │
        ▼
Chrome Content Script
        │
        ▼
SKU Detection
        │
        ▼
HTTP Request to Backend
        │
        ▼
Product Lookup
        │
        ▼
JSON Response
        │
        ▼
Interactive Hover Tooltip

⸻

Chrome Extension Structure

A dedicated extension directory was created to contain the browser-extension files.

sku-lens/
│
├── backend/
├── extension/
│   ├── manifest.json
│   └── content.js
├── test/
└── package.json

The manifest.json file defines the extension’s configuration, permissions, content scripts, and supported webpage access.

The content.js file executes inside webpages. Its responsibilities include:

* Monitoring text displayed on the page.
* Recognising strings that resemble valid SKUs.
* Detecting when the user hovers over SKU text.
* Sending the SKU to the backend API.
* Receiving structured product information.
* Displaying the result in a custom tooltip.
* Removing or repositioning the tooltip when appropriate.

⸻

SKU Detection

The extension scans webpage text for SKU-like patterns.

An example SKU is:

P65095-B21

The extension must distinguish meaningful product identifiers from ordinary words and numbers. Detected values are normalised before being sent to the backend so that formatting differences do not prevent valid products from being found.

Normalisation includes:

* Removing unnecessary spaces.
* Converting text to uppercase.
* Replacing typographic dashes with standard hyphens.
* Keeping SKU matching consistent between the frontend and backend.

For example:

" p65095–b21 "

becomes:

"P65095-B21"

⸻

Connecting the Extension to the Backend

The content script communicates with the Express backend using an HTTP request.

For example:

GET http://localhost:5050/api/sku/P65095-B21

The backend searches products.json and returns product information in JSON format.

The extension reads that response and dynamically creates a tooltip containing information such as:

* Product name
* Brand
* List price
* Data source
* Product link

This confirmed that the browser extension and backend could communicate successfully as separate components.

⸻

Tooltip Interface

A custom hover card was implemented entirely through JavaScript.

The tooltip is positioned near the detected SKU and is designed to remain inside the visible browser window. Its position is recalculated based on the cursor and viewport dimensions so that it does not appear beyond the edge of the screen.

The tooltip also includes visual styling and structured information rather than displaying raw JSON.

This establishes the extension as the presentation layer of SKU Lens. The browser extension does not contain confidential supplier logic or credentials. It simply requests information from the backend and renders the response for the user.

⸻

Caching

A lightweight caching strategy was introduced in the content script.

When a SKU has already been requested, its response can be stored temporarily and reused rather than immediately contacting the backend again.

The process becomes:

First hover
        │
        ▼
Request backend data
        │
        ▼
Store response in cache

Later hover over same SKU
        │
        ▼
Read cached response

Caching improves responsiveness and reduces unnecessary requests. This will become increasingly important when SKU Lens begins communicating with external supplier APIs, market-search services, and databases.

⸻

Error Handling

The extension was designed to fail gracefully.

Possible failure conditions include:

* The backend is not running.
* The requested SKU does not exist.
* The backend returns an error.
* The response is malformed.
* Network communication fails.

Rather than allowing the extension to crash, the tooltip displays a useful error or not-found message.

This is important because browser extensions operate inside third-party webpages and must avoid disrupting the page even when the backend is unavailable.

⸻

Local Test Environment

A simple test webpage was created inside the test directory.

It contains example SKUs such as:

P65095-B21

The page can be served locally using:

python3 -m http.server 8000 --directory test

It can then be opened at:

http://localhost:8000

This provides a controlled environment for testing hover detection without relying on an external quoting application.

The Chrome extension is loaded through Chrome’s extension management page using the “Load unpacked” option and selecting the extension directory.

⸻

Development Result

At the end of Day 2, SKU Lens could:

1. Run an Express backend on port 5050.
2. Read product information from products.json.
3. Detect a SKU displayed on a webpage.
4. Send the SKU from the browser extension to the backend.
5. Receive a structured JSON response.
6. Display product information inside a hover tooltip.
7. Reuse cached responses.
8. Handle unavailable or unknown products without crashing.

The project had now progressed beyond a backend prototype into a working full-stack interaction between a browser client and a server.

⸻

Next Development Phase

The next phase would expand the backend response beyond basic product details.

The planned intelligence response would combine:

* Product information
* List pricing
* Online market prices
* Lowest market price
* Average market price
* Highest market price
* Supplier stock status
* Source links

The architecture would also be refactored into separate routes, controllers, services, providers, utilities, and data files to prevent server.js from becoming a single large application file.


══════════════════════════════════════════════════════════════════════

SKU Lens — Development Journal (Day 3)

Today I refactored the SKU Lens backend into a modular architecture and implemented the first market-provider system. This was an important transition from an early prototype into a structure that can support multiple supplier integrations, market sources, databases, and business rules without placing all application logic inside server.js.

The previous backend stored route handling, SKU normalisation, product lookup, market-price calculations, and response construction in one file.

Although this worked for the initial prototype, it would become difficult to maintain as more features were introduced.

The application was reorganised into:

backend/
│
├── controllers/
│   └── skuController.js
│
├── data/
│   ├── products.json
│   └── market-prices.json
│
├── routes/
│   └── skuRoutes.js
│
├── services/
│   ├── marketService.js
│   ├── pricingService.js
│   └── marketProviders/
│       ├── staticProvider.js
│       ├── scorptecProvider.js
│       └── mwaveProvider.js
│
├── utils/
│
└── server.js

Each layer now has a more specific responsibility.

⸻

Routes

skuRoutes.js defines the available SKU-related API endpoints.

The current routes are:

GET /api/sku/:sku

and:

GET /api/intelligence/:sku

The routes do not perform product lookups or pricing calculations themselves. They direct incoming requests to the appropriate controller function.

This keeps URL definitions separate from business logic.

⸻

Controller Layer

skuController.js is responsible for processing incoming requests and constructing HTTP responses.

Its responsibilities include:

* Reading the SKU route parameter.
* Normalising the SKU.
* Looking up product information.
* Calling the market-intelligence service.
* Returning successful JSON responses.
* Returning 404 responses when no intelligence is available.
* Returning 500 responses when unexpected errors occur.

The controller acts as the connection between the HTTP route and the application’s internal service layer.

⸻

Service Layer

marketService.js contains the market-intelligence business logic.

Rather than reading one JSON file directly, the service now asks multiple market providers for pricing results.

The process is:

Incoming intelligence request
        │
        ▼
SKU Controller
        │
        ▼
Market Service
        │
        ├── Static Provider
        ├── Scorptec Provider
        └── Mwave Provider
        │
        ▼
Merge Results
        │
        ▼
Remove Duplicates
        │
        ▼
Calculate Statistics
        │
        ▼
Return Market Intelligence

This design means that the controller does not need to know how prices are collected.

It only requests market intelligence from the service.

⸻

Provider Architecture

A marketProviders directory was introduced.

Each provider exposes a function that accepts a SKU and returns an array of results in a consistent format.

A standard result can contain:

{
  "seller": "Mwave",
  "price": 218500,
  "stock": "Available",
  "url": "https://www.mwave.com.au",
  "provider": "mwave"
}

Using a consistent provider response shape allows the market service to combine results from different sources without requiring special handling for each supplier.

⸻

Static Provider

staticProvider.js reads the existing market-prices.json file.

This provider acts as the initial fallback source while live external integrations are still being developed.

It converts locally stored records into the common provider result format.

The static provider is useful for:

* Local development
* Predictable testing
* Demonstrations
* Fallback data
* Developing the user interface without requiring internet access

⸻

Mock Scorptec and Mwave Providers

Mock providers were created for Scorptec and Mwave.

These providers currently contain test product records rather than accessing the real websites.

For the test SKU:

P65095-B21

the providers return simulated prices and stock information.

The purpose of these mock providers is not to provide real pricing yet. Their purpose is to verify that the provider architecture can:

* Query multiple sources.
* Run providers concurrently.
* Combine their results.
* Continue operating if one provider fails.
* Calculate statistics across all returned records.

Once live integrations are introduced, the internal implementation of these files can be replaced without changing the route, controller, extension, or API response format.

⸻

Concurrent Provider Requests

The provider requests are executed using:

Promise.all()

This allows independent providers to run at approximately the same time rather than waiting for one provider to finish before starting the next.

Conceptually:

Sequential execution:

Provider A → wait → Provider B → wait → Provider C

Concurrent execution:

Provider A ┐
Provider B ├── run together
Provider C ┘

Concurrent requests reduce the overall response time, especially when future providers communicate with external websites and supplier APIs.

⸻

Provider Failure Isolation

Each provider is executed through a protected wrapper.

If a provider throws an error, the error is logged and that provider returns an empty result set.

The remaining providers can still complete successfully.

For example:

Scorptec provider fails
        │
        ▼
Log error
        │
        ▼
Return []
        │
        ▼
Continue using Static and Mwave results

This improves resilience because one unavailable supplier should not prevent the entire intelligence endpoint from responding.

⸻

Duplicate Removal

Results from multiple providers may occasionally represent the same seller and price.

A Map is used to remove duplicate records based on a generated key containing the seller and price.

For example:

Scorptec-214900

This prevents identical results from affecting the calculated average or appearing repeatedly in the extension.

⸻

Market Statistics

After provider results are collected, the service calculates:

* Lowest price
* Average price
* Highest price
* Number of valid price results

Invalid values are excluded before performing calculations.

For the current test data, the intelligence endpoint returned five combined price results and correctly calculated the market summary.

⸻

Intelligence Endpoint

The completed endpoint is:

GET /api/intelligence/P65095-B21

It now returns a response containing both product and market information.

The result includes:

* Normalised SKU
* Product name
* Brand
* List price
* Product source
* Product URL
* Lowest market price
* Average market price
* Highest market price
* Result count
* Individual provider results

The endpoint was tested successfully and returned results from:

* Static local data
* Mock Scorptec provider
* Mock Mwave provider

⸻

Simplifying server.js

server.js was reduced to its core infrastructure responsibilities:

* Creating the Express application.
* Enabling CORS.
* Enabling JSON request parsing.
* Registering the SKU routes.
* Providing the health endpoint.
* Providing a fallback 404 response.
* Starting the server on port 5050.

This results in a cleaner application entry point and makes the backend easier to understand.

⸻

Git Milestones

Git is being used to preserve stable stages of the project.

The early repository contained the initial backend and browser extension.

A later milestone introduced the SKU intelligence endpoint.

The provider architecture represents another significant feature milestone and can be committed using:

git add .

git commit -m "feat: add modular market provider architecture"

This creates a recoverable point before introducing live external-provider integrations.

⸻

GitHub Copilot Project Instructions

A project-specific file was created at:

.github/copilot-instructions.md

This file documents:

* Build and development commands
* Project architecture
* SKU-normalisation rules
* API response conventions
* Caching behaviour
* Data formats
* Currency formatting
* Security requirements
* Testing procedures

These instructions help future Copilot sessions understand the codebase before suggesting modifications.

No additional MCP servers were configured at this stage because the priority remains completing the core product before expanding the development toolchain.

⸻

Development Result

At the end of Day 3, SKU Lens had:

1. A working Chrome extension.
2. A functioning Express backend.
3. Dedicated routes and controllers.
4. A reusable market service.
5. A provider-based market architecture.
6. Static, Scorptec, and Mwave providers.
7. Concurrent provider execution.
8. Provider-level error isolation.
9. Duplicate-result removal.
10. Lowest, average, and highest price calculations.
11. A combined product-intelligence endpoint.
12. Project-specific Copilot instructions.
13. Git version control with a clean milestone structure.

The application now has a foundation that can support real online market integrations without requiring major changes to the browser extension or controller layer.

⸻

Next Development Phase

The next phase is to replace one mock provider with a live data source.

The expected flow will be:

SKU
        │
        ▼
Provider
        │
        ▼
HTTP Request
        │
        ▼
External Product Page or API
        │
        ▼
Parse Product Information
        │
        ▼
Normalise Provider Result
        │
        ▼
Market Service
        │
        ▼
Extension Tooltip

Before accessing a live retailer, the backend will introduce a reusable HTTP client and an HTML parser. This will centralise network behaviour and make it easier to implement timeout handling, HTTP status validation, redirects, headers, caching, and consistent error handling across providers.

══════════════════════════════════════════════════════════════════════

SKU Lens — Development Journal (Day 4)

Today I prepared the SKU Lens backend for its first live external market integration by introducing reusable HTTP and HTML-parsing infrastructure.

Until this stage, the market-provider architecture was functioning with local static data and mock Scorptec and Mwave providers. The next requirement is allowing providers to retrieve and interpret real external product information.

Rather than placing network and parsing logic directly inside individual providers, two reusable services were introduced:

backend/services/httpClient.js
backend/services/htmlParser.js

This maintains the separation of concerns established during the backend refactor.

⸻

Reusable HTTP Client

httpClient.js provides a centralised mechanism for retrieving external web content.

It uses Node.js fetch functionality and includes support for:

* GET requests
* Request headers
* Redirect handling
* HTTP status validation
* Request timeouts
* AbortController
* HTML text responses

Centralising HTTP behaviour means future providers do not each need to implement their own networking infrastructure.

The intended architecture is:

Provider
    │
    ▼
httpClient.js
    │
    ▼
External Website
    │
    ▼
HTML Response
    │
    ▼
Provider

A dedicated test file was created:

test/httpClientTest.js

The HTTP client was tested against example.com and successfully retrieved HTML content.

The test returned:

Request successful
HTML length: 559

This verified that the reusable network layer is functioning.

⸻

HTML Parsing with Cheerio

The Cheerio package was introduced to parse HTML returned by external websites.

Cheerio loads raw HTML and allows elements to be queried using CSS-style selectors.

A reusable parser module was created:

backend/services/htmlParser.js

The module includes functionality for:

* Loading HTML.
* Cleaning extracted text.
* Converting formatted price strings into numeric values.

For example:

"$218,500.00"

can be converted into:

218500

This is important because market calculations require numeric values rather than formatted display strings.

⸻

Parser Testing

A dedicated parser test was created:

test/htmlParserTest.js

The test HTML contained:

HPE ProLiant DL360 Gen12

and:

$218,500.00

The parser successfully returned:

{
  name: 'HPE ProLiant DL360 Gen12',
  price: 218500
}

This verified the complete local parsing flow before connecting it to a real provider.

⸻

Node.js Compatibility

Installing Cheerio revealed a Node.js engine compatibility warning.

The existing environment was running:

Node v20.13.1

while the installed Cheerio version required:

Node >= 20.18.1

The existing Node executable was:

/usr/local/bin/node

and was not managed by Homebrew.

Node 20.20.2 was installed using Homebrew.

The Homebrew installation is located at:

/opt/homebrew/opt/node@20/bin/node

The shell PATH was updated so that the Homebrew installation takes priority.

The final environment was verified as:

Node v20.20.2
npm 10.8.2

This resolved the runtime-version mismatch.

⸻

API Verification

After the environment changes, the Express backend was verified through the health endpoint:

GET /api/health

The server returned a successful response identifying itself as the SKU Lens API.

The full intelligence endpoint was also tested:

GET /api/intelligence/P65095-B21

The endpoint successfully returned:

* Product information.
* Three static market records.
* Mock Scorptec pricing.
* Mock Mwave pricing.
* Lowest market price.
* Average market price.
* Highest market price.
* Result count.

The returned statistics were:

Lowest: 210500
Average: 217680
Highest: 226000
Results: 5

This confirms that the modular intelligence pipeline remains functional after introducing the new HTTP and parsing infrastructure.

⸻

Current Architecture

The backend now has the following conceptual flow:

Express Server
        │
        ▼
Routes
        │
        ▼
Controllers
        │
        ▼
Services
        │
        ├── Pricing Service
        ├── Market Service
        ├── HTTP Client
        └── HTML Parser
                │
                ▼
        Market Providers
                │
                ├── Static
                ├── Scorptec
                └── Mwave

The HTTP client and HTML parser are reusable infrastructure that can support multiple future providers.

⸻

Development Result

At the end of Day 4, SKU Lens has:

1. A working Express API.
2. A working Chrome-extension client.
3. Modular routes, controllers, and services.
4. A provider-based market architecture.
5. Concurrent provider execution.
6. Provider failure isolation.
7. Market-price aggregation and statistics.
8. A reusable HTTP client.
9. HTTP timeout support.
10. HTTP status validation.
11. A reusable Cheerio HTML parser.
12. Text-cleaning utilities.
13. Price-parsing utilities.
14. Dedicated HTTP-client and parser tests.
15. Node.js v20.20.2 configured as the active runtime.
16. A verified health endpoint.
17. A verified end-to-end intelligence endpoint.

⸻

Next Development Phase

The next milestone is to replace one mock market provider with the first live integration.

Before implementing the provider, the external source must be inspected to determine how its product data is delivered.

Possible approaches include:

* Server-rendered HTML.
* A public or documented API.
* An underlying JSON endpoint.
* Dynamically rendered browser content.

Once the data source is understood, the provider can use the shared HTTP client and parsing infrastructure to return a normalised SKU Lens market result.

The goal is to preserve the existing architecture:

SKU
    ↓
Provider
    ↓
HTTP Client
    ↓
External Data Source
    ↓
Parser
    ↓
Normalised Result
    ↓
Market Service
    ↓
Intelligence API
    ↓
Browser Extension

