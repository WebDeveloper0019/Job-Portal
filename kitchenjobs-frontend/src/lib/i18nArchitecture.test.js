import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "@formatjs/icu-messageformat-parser";

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const workspaceRoot = resolve(frontendRoot, "..");
const locales = ["en", "hi"];
const criticalNamespaces = ["auth", "applications", "errors", "safety", "payments", "consent"];

const flatten = (value, prefix = "", result = {}) => {
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === "object" && !Array.isArray(child)) flatten(child, path, result);
    else result[path] = String(child);
  }
  return result;
};

const variables = (message) => {
  const result = new Set();
  const visit = (nodes) => nodes.forEach((node) => {
    if ([1, 2, 3, 4, 5, 6].includes(node.type)) result.add(node.value);
    Object.values(node.options || {}).forEach((option) => visit(option.value));
    if (node.children) visit(node.children);
  });
  visit(parse(message));
  return [...result].sort();
};

test("canonical registry exposes exactly English and Hindi as live", () => {
  const registry = JSON.parse(readFileSync(join(workspaceRoot, "config", "locales.json"), "utf8"));
  const generated = JSON.parse(readFileSync(join(frontendRoot, "src", "i18n", "localeRegistry.generated.json"), "utf8"));
  assert.deepEqual(generated, registry);
  const live = Object.entries(registry.locales).filter(([, config]) => config.status === "live").map(([locale]) => locale);
  assert.deepEqual(live, locales);
  assert.equal(registry.defaultLocale, "en");
  for (const locale of locales) {
    assert.match(registry.locales[locale].tag, /^[a-z]{2}-IN$/);
    assert.ok(["ltr", "rtl"].includes(registry.locales[locale].direction));
  }
});

test("English and Hindi catalogues have identical files, keys and ICU variables", () => {
  const files = readdirSync(join(frontendRoot, "src", "messages", "en")).filter((name) => name.endsWith(".json")).sort();
  assert.deepEqual(files, readdirSync(join(frontendRoot, "src", "messages", "hi")).filter((name) => name.endsWith(".json")).sort());
  for (const namespace of criticalNamespaces) assert.ok(files.includes(`${namespace}.json`));
  for (const file of files) {
    const english = flatten(JSON.parse(readFileSync(join(frontendRoot, "src", "messages", "en", file), "utf8")));
    const hindi = flatten(JSON.parse(readFileSync(join(frontendRoot, "src", "messages", "hi", file), "utf8")));
    assert.deepEqual(Object.keys(english).sort(), Object.keys(hindi).sort(), file);
    for (const key of Object.keys(english)) {
      assert.ok(english[key].trim(), `${file}:${key} missing English`);
      assert.ok(hindi[key].trim(), `${file}:${key} missing Hindi`);
      assert.deepEqual(variables(english[key]), variables(hindi[key]), `${file}:${key} ICU variables differ`);
    }
  }
});

test("active catalogues contain no Hinglish locale or Romanized Hindi option", () => {
  const messages = locales.flatMap((locale) => readdirSync(join(frontendRoot, "src", "messages", locale)).map((file) => readFileSync(join(frontendRoot, "src", "messages", locale, file), "utf8"))).join("\n");
  assert.doesNotMatch(messages, /hinglish/i);
  assert.doesNotMatch(messages, /job ke liye|profile complete karo|resume upload karein|aapka application/i);
});

test("shared login and footer components reference existing UI messages", () => {
  const ui = JSON.parse(readFileSync(join(frontendRoot, "src", "messages", "en", "ui.json"), "utf8")).ui;
  const components = [
    "components/auth/LoginForm.jsx",
    "components/common/Footer/Footer.jsx",
    "components/common/Footer/NewsletterSignup.jsx",
  ];
  for (const component of components) {
    const source = readFileSync(join(frontendRoot, "src", component), "utf8");
    const referenced = [...source.matchAll(/\bt\(\"([^\"]+)\"/g)].map((match) => match[1]);
    for (const key of referenced) assert.ok(Object.hasOwn(ui, key), `${component} references missing ui.${key}`);
  }
});
