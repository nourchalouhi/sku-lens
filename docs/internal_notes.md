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

