"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
);

assert.equal(manifest.manifest_version, 3, "Manifest V3 is required");
assert.match(manifest.version, /^\d+\.\d+\.\d+$/, "Version must be semver");
assert.deepEqual(
  [...manifest.permissions].sort(),
  ["activeTab", "scripting"],
  "Only the minimum active-tab permissions should be requested",
);
assert.equal(
  manifest.host_permissions,
  undefined,
  "Persistent host permissions are not allowed",
);

const requiredFiles = [
  manifest.action.default_popup,
  "popup.css",
  "popup.js",
  "content-script.js",
  "lib/color-utils.js",
  ...Object.values(manifest.icons),
];

for (const relativePath of new Set(requiredFiles)) {
  const absolutePath = path.join(root, relativePath);
  assert.ok(fs.existsSync(absolutePath), `Missing package file: ${relativePath}`);
  assert.ok(fs.statSync(absolutePath).size > 0, `Empty package file: ${relativePath}`);
}

for (const iconPath of Object.values(manifest.icons)) {
  const signature = fs.readFileSync(path.join(root, iconPath)).subarray(0, 8);
  assert.equal(
    signature.toString("hex"),
    "89504e470d0a1a0a",
    `${iconPath} must be a PNG`,
  );
}

const popup = fs.readFileSync(path.join(root, "popup.html"), "utf8");
assert.doesNotMatch(
  popup,
  /<(?:script|link)[^>]+(?:src|href)=["']https?:/i,
  "Remote executable resources violate MV3 policy",
);

console.log(`Validated ${manifest.name} ${manifest.version} (Manifest V3).`);
