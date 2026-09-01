"use strict";

const {
  loadHtml,
  cleanText,
  parsePrice
} = require(
  "../backend/services/htmlParser"
);

const html = `
<html>
  <body>
    <h1 class="product-name">
      HPE ProLiant DL360 Gen12
    </h1>

    <span class="price">
      $218,500.00
    </span>
  </body>
</html>
`;

const $ = loadHtml(html);

const name = cleanText(
  $(".product-name").text()
);

const price = parsePrice(
  $(".price").text()
);

console.log({
  name,
  price
});