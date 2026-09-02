import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defaultLocale, isLiveLocale, liveLocales, localeRegistry } from "../config/localeRegistry.js";

test("backend locale adapter matches the canonical workspace registry", () => {
  const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const canonical = JSON.parse(readFileSync(resolve(workspaceRoot, "config", "locales.json"), "utf8"));
  const generated = JSON.parse(readFileSync(resolve(workspaceRoot, "kitchenjobs-backend", "config", "localeRegistry.generated.json"), "utf8"));
  assert.deepEqual(generated, canonical);
  assert.deepEqual(localeRegistry, canonical.locales);
  assert.equal(defaultLocale, canonical.defaultLocale);
  assert.deepEqual(liveLocales, ["en", "hi"]);
  assert.equal(isLiveLocale("hinglish"), false);
});
