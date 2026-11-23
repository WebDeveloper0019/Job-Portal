import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");
const asset = (relative) => readFile(new URL(`../../public/${relative}`, import.meta.url));

const pngSize = (buffer) => {
  assert.deepEqual(
    [...buffer.subarray(0, 8)],
    [137, 80, 78, 71, 13, 10, 26, 10]
  );
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
};

test("favicon metadata and web manifest use explicit PNG identity assets", async () => {
  const [layout, manifest] = await Promise.all([
    source("../app/layout.js"),
    source("../app/manifest.js"),
  ]);

  assert.match(layout, /favicon-32\.png/);
  assert.match(layout, /favicon-48\.png/);
  assert.match(layout, /apple-touch-icon\.png/);
  assert.doesNotMatch(layout, /icons:[\s\S]*image\/svg\+xml/);
  assert.match(manifest, /logo-icon-192\.png/);
  assert.match(manifest, /logo-icon-512\.png/);
  assert.doesNotMatch(manifest, /image\/svg\+xml/);
});

test("PNG favicon, Apple icon and crawler logo have their declared dimensions", async () => {
  const expected = new Map([
    ["images/logo/favicon-32.png", 32],
    ["images/logo/favicon-48.png", 48],
    ["images/logo/apple-touch-icon.png", 180],
    ["images/logo/logo-icon-192.png", 192],
    ["images/logo/logo-icon-512.png", 512],
  ]);

  for (const [path, size] of expected) {
    assert.deepEqual(pngSize(await asset(path)), { width: size, height: size });
  }
});

test("public organization structured data exposes the 512px PNG logo", async () => {
  const [home, publicPages, blogSeo] = await Promise.all([
    source("../app/page.js"),
    source("../components/seo/PublicPageStructuredData.jsx"),
    source("./publicContentSeo.js"),
  ]);

  for (const schema of [home, publicPages, blogSeo]) {
    assert.match(schema, /logo-icon-512\.png/);
    assert.match(schema, /width: 512/);
    assert.match(schema, /height: 512/);
  }
});
