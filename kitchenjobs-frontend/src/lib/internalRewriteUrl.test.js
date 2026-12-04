import assert from "node:assert/strict";
import test from "node:test";

import { createInternalRewriteUrl } from "./internalRewriteUrl.js";

const nextUrl = (value) => ({
  clone: () => new URL(value),
});

test("internal HTTPS loopback rewrites use the standalone server HTTP transport", () => {
  const url = createInternalRewriteUrl(
    nextUrl("https://localhost:3000/en/jobs/all-jobs/in-delhi")
  );

  assert.equal(url.href, "http://localhost:3000/en/jobs/all-jobs/in-delhi");
});

test("public HTTPS rewrite origins remain unchanged", () => {
  const url = createInternalRewriteUrl(
    nextUrl("https://kitchenjobs.in/en/jobs/all-jobs/in-delhi")
  );

  assert.equal(url.href, "https://kitchenjobs.in/en/jobs/all-jobs/in-delhi");
});

test("local development HTTP origins remain unchanged", () => {
  const url = createInternalRewriteUrl(
    nextUrl("http://localhost:3000/en/jobs/all-jobs/in-delhi")
  );

  assert.equal(url.href, "http://localhost:3000/en/jobs/all-jobs/in-delhi");
});
