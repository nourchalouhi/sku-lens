This file creates a very small backend web server. Its job is:

Receive a SKU from the browser
→ look for that SKU in products.json
→ return product information as JSON

Your extension asks:

“Do you know anything about P65095-B21?”

This server answers.

⸻

Full flow first

When the browser requests:

http://localhost:5050/api/sku/P65095-B21

the server does this:

1. Receives the request
2. Extracts P65095-B21 from the URL
3. Converts it to uppercase
4. Searches products.json
5. Returns the matching product
6. Sends a 404 response if no product exists

Now let’s break down every line.

⸻

1. Import Express

const express = require("express");

What is const?

const creates a variable that cannot be reassigned.

const name = "Nour";

You cannot later do:

name = "Someone else";

For this project, express will always refer to the Express package, so const is appropriate.

What is require()?

require() loads code from another package or file.

require("express")

means:

Load the Express package from node_modules.

When you ran:

npm install express

npm downloaded Express and placed it inside:

node_modules/

What is Express?

Express is a Node.js framework for creating web servers and APIs.

Without Express, we would need to manually handle low-level HTTP behaviour. Express gives us simple methods such as:

app.get()
app.post()
app.listen()

⸻

2. Import CORS

const cors = require("cors");

This loads the cors package.

CORS means:

Cross-Origin Resource Sharing

Your browser extension and your backend are different origins.

For example:

Extension/page:
http://localhost:8000
Backend:
http://localhost:5050

The ports are different, so the browser treats them as separate origins.

By default, browsers may block one origin from calling another. CORS allows your backend to say:

This other origin is permitted to make requests to me.

⸻

3. Import the product data

const products = require("./products.json");

This loads your local JSON file.

The ./ means:

Look in the current folder.

Since server.js is inside:

backend/

this line looks for:

backend/products.json

Suppose products.json contains:

{
  "P65095-B21": {
    "name": "HPE ProLiant DL360 Gen12",
    "brand": "HPE",
    "listPrice": 216000
  }
}

After importing it, JavaScript treats it like an object:

products["P65095-B21"]

returns:

{
  name: "HPE ProLiant DL360 Gen12",
  brand: "HPE",
  listPrice: 216000
}

⸻

Creating the server application

const app = express();

express() creates an Express application.

Think of app as the server configuration object.

You use it to tell Express:

Which middleware to use
Which URLs to respond to
What data to return
Which port to listen on

So later:

app.use(...)
app.get(...)
app.listen(...)

are all configuring the server.

⸻

5. Define the port

const PORT = 5050;

A port is like a numbered door on your computer.

Your computer is:

localhost

Your Express server is listening at door:

5050

Together:

http://localhost:5050

Other applications might use different ports:

3000 → React or Next.js
5050 → your backend
8000 → your test page

Only one process can normally use a particular port at a time.

⸻

Middleware

app.use(cors());

This enables CORS for incoming requests.

What is middleware?

Middleware is code that runs between:

Incoming request
→ route handler
→ outgoing response

You can think of it like an airport checkpoint.

Before the request reaches your route, middleware may:

* check permissions
* read JSON
* log requests
* validate authentication
* add security headers

Here, cors() adds the headers required to allow cross-origin requests.

⸻

app.use(express.json());

This middleware tells Express:

If someone sends JSON in the request body, parse it into a JavaScript object.

For example, later you may create:

POST /api/products

with a body:

{
  "sku": "ABC123",
  "price": 100
}

Without express.json(), Express would not automatically convert that JSON into a usable JavaScript object.

For the current GET route, you are not using a request body, but this middleware prepares the server for future API routes.

⸻

The API route

app.get("/api/sku/:sku", (req, res) => {

This is the most important line.

It defines a route.

It means:

When someone sends a GET request matching /api/sku/something, run this function.

⸻

What is GET?

GET is an HTTP method used to retrieve information.

Examples:

GET /api/sku/P65095-B21
GET /api/users/10
GET /api/products

GET should normally read data without changing it.

Later, other common HTTP methods include:

POST   → create data
PUT    → replace data
PATCH  → partially update data
DELETE → delete data

⸻

What is :sku?

"/api/sku/:sku"

The colon means sku is a dynamic route parameter.

This route matches:

/api/sku/P65095-B21
/api/sku/ABC123
/api/sku/UNKNOWN-123

The value after /api/sku/ becomes available as:

req.params.sku

⸻

What is this function?

(req, res) => {

This is an arrow function.

It is a shorter way to write:

function (req, res) {

The two arguments are:

req = request
res = response

req

Contains information sent by the client.

Examples:

req.params
req.query
req.body
req.headers

res

Lets the server send information back.

Examples:

res.json(...)
res.status(...)
res.send(...)

⸻

Reading and normalising the SKU

const sku = req.params.sku.toUpperCase();

This line has several steps.

First:

req.params.sku

If the URL is:

/api/sku/p65095-b21

then:

req.params.sku

equals:

"p65095-b21"

Then:

.toUpperCase()

changes it to:

"P65095-B21"

Finally, the result is stored in:

const sku

Why uppercase it?

Your JSON keys are uppercase:

"P65095-B21"

JavaScript object keys are case-sensitive.

This would not match:

p65095-b21

So normalising the input avoids inconsistent casing.

⸻

Looking up the product

const product = products[sku];

This performs an object lookup.

Suppose:

sku === "P65095-B21"

Then this is equivalent to:

const product = products["P65095-B21"];

If the SKU exists, product becomes:

{
  name: "HPE ProLiant DL360 Gen12",
  brand: "HPE",
  listPrice: 216000
}

If it does not exist, JavaScript returns:

undefined

That is why the next check works.

⸻

Handling a missing product

if (!product) {

The exclamation mark means:

not

So this means:

If product does not exist.

If product is undefined, then:

!product

is true.

The code inside the block runs.

⸻

return res.status(404).json({
  sku,
  found: false,
  message: "SKU not found"
});

This sends an error response.

res.status(404)

Sets the HTTP status code to:

404 Not Found

HTTP status codes communicate the outcome of a request.

Common examples:

200 → success
201 → created
400 → invalid request
401 → not authenticated
403 → not permitted
404 → resource not found
500 → server error

.json(...)

Sends JSON back to the browser:

{
  "sku": "UNKNOWN-123",
  "found": false,
  "message": "SKU not found"
}

Why return?

The return stops the function immediately.

Without return, JavaScript would continue and attempt to send the successful response as well.

A request should receive only one response.

This is correct:

if (!product) {
  return res.status(404).json(...);
}

It means:

No product found
→ send 404
→ stop processing this request

⸻

Returning a successful result

res.json({
  sku,
  found: true,
  ...product
});

This sends a successful JSON response.

The object contains:

sku,
found: true,
...product

⸻

Object shorthand

This:

{
  sku
}

is shorthand for:

{
  sku: sku
}

If:

sku === "P65095-B21"

then the result becomes:

{
  "sku": "P65095-B21"
}

⸻

Spread syntax

...product

is called the spread operator.

Suppose:

product = {
  name: "HPE ProLiant DL360 Gen12",
  brand: "HPE",
  listPrice: 216000
};

Then:

{
  sku,
  found: true,
  ...product
}

becomes:

{
  sku: "P65095-B21",
  found: true,
  name: "HPE ProLiant DL360 Gen12",
  brand: "HPE",
  listPrice: 216000
}

It copies the properties from product into the new response object.

Without spread syntax, you would write:

res.json({
  sku: sku,
  found: true,
  name: product.name,
  brand: product.brand,
  listPrice: product.listPrice,
  source: product.source,
  url: product.url
});

The spread operator is shorter and automatically includes all product properties.

⸻

Starting the server

app.listen(PORT, () => {

This tells Express:

Start listening for HTTP requests on port 5050.

The second argument is another arrow function.

It runs once after the server starts successfully.

⸻

console.log(`SKU Lens backend running on http://localhost:${PORT}`);

This prints a message in the terminal.

The backticks create a template literal:

`SKU Lens backend running on http://localhost:${PORT}`

Template literals allow variables inside strings using:

${variable}

Since:

PORT === 5050

the result is:

SKU Lens backend running on http://localhost:5050

The final closing characters:

});

close the callback function and the app.listen() call.

⸻

The structure of the file

Your server file follows a very common structure:

1. Imports
2. Configuration
3. Middleware
4. Routes
5. Server startup

Mapped to your code:

// 1. Imports
const express = require("express");
const cors = require("cors");
const products = require("./products.json");
// 2. Configuration
const app = express();
const PORT = 5050;
// 3. Middleware
app.use(cors());
app.use(express.json());
// 4. Routes
app.get("/api/sku/:sku", (req, res) => {
  // route logic
});
// 5. Server startup
app.listen(PORT, () => {
  console.log(...);
});

This order is useful because the server is configured before it starts listening.

⸻

Request lifecycle

When the extension calls:

GET http://localhost:5050/api/sku/P65095-B21

the sequence is:

1. Request reaches port 5050
2. Express receives it
3. CORS middleware runs
4. Express matches /api/sku/:sku
5. req.params.sku becomes P65095-B21
6. SKU is converted to uppercase
7. products[sku] is checked
8. Product is found
9. JSON response is created
10. Browser receives the response

The response is:

{
  "sku": "P65095-B21",
  "found": true,
  "name": "HPE ProLiant DL360 Gen12",
  "brand": "HPE",
  "listPrice": 216000,
  "source": "Internal test price list",
  "url": "https://www.hpe.com"
}

⸻

Same code with plain-English comments

// Load the Express package so we can create an API server.
const express = require("express");
// Load CORS so webpages/extensions can call our backend.
const cors = require("cors");
// Load temporary product information from a JSON file.
const products = require("./products.json");
// Create the Express server application.
const app = express();
// Choose the local network port for the backend.
const PORT = 5050;
// Allow requests from other origins.
app.use(cors());
// Allow Express to parse JSON request bodies.
app.use(express.json());
// Create an endpoint for looking up a product by SKU.
app.get("/api/sku/:sku", (req, res) => {
  // Read the SKU from the URL and normalise it to uppercase.
  const sku = req.params.sku.toUpperCase();
  // Look for that SKU inside products.json.
  const product = products[sku];
  // If the product does not exist, return a 404 response.
  if (!product) {
    return res.status(404).json({
      sku: sku,
      found: false,
      message: "SKU not found"
    });
  }
  // If the product exists, return its information.
  res.json({
    sku: sku,
    found: true,
    ...product
  });
});
// Start the server and listen for requests on port 5050.
app.listen(PORT, () => {
  console.log(`SKU Lens backend running on http://localhost:${PORT}`);
});

The key concepts to memorise

require()        → imports a package or file
express()        → creates the server application
app.use()        → installs middleware
app.get()        → creates a GET endpoint
req              → incoming request
res              → outgoing response
req.params.sku   → SKU taken from the URL
products[sku]    → object lookup
if (!product)    → handles a missing result
res.status(404)  → sends a Not Found status
res.json()       → sends JSON back
...product       → copies product fields
app.listen()     → starts the server

The core logic is only this:

const sku = req.params.sku.toUpperCase();
const product = products[sku];
if (!product) {
  return res.status(404).json(...);
}
res.json(...);

Everything else sets up the server so that logic can be reached through a URL.