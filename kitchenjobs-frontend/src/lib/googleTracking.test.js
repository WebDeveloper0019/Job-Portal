import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const layout = readFileSync(new URL("../app/layout.js", import.meta.url), "utf8");
const policy = readFileSync(new URL("./contentSecurityPolicy.mjs", import.meta.url), "utf8");
const adsTxt = readFileSync(new URL("../../public/ads.txt", import.meta.url), "utf8");

test("AdSense publisher identity is emitted once and matches ads.txt", () => {
  assert.equal((layout.match(/google-adsense-account/g) || []).length, 1);
  assert.equal((layout.match(/ca-pub-9012720481321002/g) || []).length, 1);
  assert.match(
    layout,
    /<meta\s+name="google-adsense-account"\s+content="ca-pub-9012720481321002"\s*\/>/,
  );
  assert.equal(
    adsTxt.trim(),
    "google.com, pub-9012720481321002, DIRECT, f08c47fec0942fa0",
  );
});

test("Google Tag Manager and GA4 are installed once with the noscript fallback", () => {
  assert.equal((layout.match(/GTM-NF2HMJ5V/g) || []).length, 1);
  assert.equal((layout.match(/G-YFHS8Y42D2/g) || []).length, 1);
  assert.match(layout, /googletagmanager\.com\/gtm\.js/);
  assert.match(layout, /googletagmanager\.com\/ns\.html/);
  assert.match(layout, /googletagmanager\.com\/gtag\/js/);
  assert.match(layout, /<noscript>/);
  assert.match(layout, /analytics_storage: 'denied'/);
  assert.match(layout, /ad_storage: 'denied'/);
});

test("content security policy permits Google tracking delivery", () => {
  assert.match(policy, /https:\/\/www\.googletagmanager\.com/);
  assert.match(policy, /https:\/\/\*\.google-analytics\.com/);
  assert.match(policy, /https:\/\/\*\.analytics\.google\.com/);
});

test("content security policy permits the Cloudflare Web Analytics beacon", () => {
  assert.match(policy, /https:\/\/static\.cloudflareinsights\.com/);
  assert.match(policy, /https:\/\/cloudflareinsights\.com/);
});
