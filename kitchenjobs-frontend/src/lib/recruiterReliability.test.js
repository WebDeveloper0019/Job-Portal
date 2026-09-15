import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = (relativePath) =>
  readFile(new URL(relativePath, import.meta.url), "utf8");

test("recruiter server navigation restores refresh-only sessions", async () => {
  const proxy = await source("../proxy.js");
  assert.match(proxy, /kj_refresh_token/);
  assert.match(proxy, /\/auth\/refresh/);
  assert.match(proxy, /requestHeaders\.set\("cookie", shared\.cookieHeader\)/);
  assert.match(proxy, /requestHeaders\.set\("cookie", result\.cookieHeader\)/);
  assert.match(proxy, /response\.headers\.append\("set-cookie", cookie\)/);
});

test("recruiter direct routes share the completed-onboarding guard", async () => {
  const layouts = await Promise.all(
    ["applications", "analytics", "billing", "notifications"].map((route) =>
      source(`../app/recruiter/${route}/layout.jsx`)
    )
  );
  layouts.forEach((layout) => assert.match(layout, /RecruiterProtectedShell/));
});

test("recruiter purchases go directly to combined checkout", async () => {
  const [catalog, cartPage, checkout] = await Promise.all([
    source("./PricingCatalogAdmin.jsx"),
    source("../app/recruiter/cart/page.jsx"),
    source("../app/recruiter/checkout/page.jsx"),
  ]);
  assert.match(catalog, /t\("buyNow"\)/);
  assert.match(catalog, /router\.push\(authenticated \? "\/recruiter\/checkout"/);
  assert.doesNotMatch(catalog, /Add to cart|Add plan to cart/);
  assert.match(cartPage, /redirect\("\/recruiter\/checkout"\)/);
  assert.match(checkout, /Review and pay/);
});
