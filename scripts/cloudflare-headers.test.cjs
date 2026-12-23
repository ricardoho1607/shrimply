"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildHeaders } = require("./cloudflare-headers.cjs");

test("Cloudflare headers avoid immutable 1-year caching on unhashed /resources/optimized/* files", () => {
  const { text } = buildHeaders({ headers: [] });
  assert.match(
    text,
    /\/_next\/static\/\*\n  Cache-Control: public, max-age=31536000, immutable/,
  );
  assert.match(
    text,
    /\/resources\/optimized\/\*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000/,
  );
  assert.doesNotMatch(
    text,
    /\/resources\/optimized\/\*\n  Cache-Control:[^\n]*immutable/,
  );
});
