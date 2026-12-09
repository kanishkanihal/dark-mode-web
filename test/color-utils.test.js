"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseColor,
  luminance,
  darkBackground,
  lightText,
} = require("../lib/color-utils");

test("parses computed rgb and rgba colors", () => {
  assert.deepEqual(parseColor("rgb(12, 34, 56)"), {
    r: 12,
    g: 34,
    b: 56,
    a: 1,
  });
  assert.deepEqual(parseColor("rgba(10, 20, 30, 50%)"), {
    r: 10,
    g: 20,
    b: 30,
    a: 0.5,
  });
  assert.equal(parseColor("transparent"), null);
});

test("calculates relative luminance at both extremes", () => {
  assert.equal(luminance({ r: 0, g: 0, b: 0 }), 0);
  assert.equal(luminance({ r: 255, g: 255, b: 255 }), 1);
  assert.ok(luminance({ r: 255, g: 0, b: 0 }) > 0.21);
});

test("maps light backgrounds into a bounded dark range", () => {
  assert.match(
    darkBackground({ r: 255, g: 255, b: 255 }),
    /^hsl\(0 0\.0% 8\.0%\)$/,
  );
  assert.match(
    darkBackground({ r: 230, g: 210, b: 190 }),
    /^hsl\(\d+ \d+\.\d% \d+\.\d%\)$/,
  );
});

test("maps dark text into a readable light range", () => {
  assert.match(
    lightText({ r: 0, g: 0, b: 0 }),
    /^hsl\(0 0\.0% 90\.5%\)$/,
  );
});
