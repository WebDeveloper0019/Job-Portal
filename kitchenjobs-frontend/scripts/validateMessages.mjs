import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { parse } from "@formatjs/icu-messageformat-parser";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (file) => {
  const text = readFileSync(file, "utf8");
  const syntax = ts.parseJsonText(file, text);
  assert.equal(syntax.parseDiagnostics.length, 0, `${file}: invalid JSON`);
  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const seen = new Set();
      for (const property of node.properties) {
        const key = property.name?.text;
        assert.ok(!seen.has(key), `${file}: duplicate key ${key}`);
        seen.add(key);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(syntax);
  return JSON.parse(text);
};
const flatten = (object, prefix = "", result = {}) => {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") result[path] = value;
    else { assert.ok(value && typeof value === "object" && !Array.isArray(value), `Invalid message ${path}`); flatten(value, path, result); }
  }
  return result;
};
const argumentsOf = (message) => {
  const argumentsFound = new Set();
  const visit = (nodes) => {
    for (const node of nodes) {
      if ([1, 2, 3, 4, 5, 6].includes(node.type)) argumentsFound.add(node.value);
      for (const option of Object.values(node.options || {})) visit(option.value);
      if (node.children) visit(node.children);
    }
  };
  visit(parse(message));
  return [...argumentsFound].sort();
};
const registry = readJson(resolve(root, "../config/locales.json"));
assert.deepEqual(readJson(resolve(root, "src/i18n/localeRegistry.generated.json")), registry, "Run npm run i18n:generate");
assert.deepEqual(readJson(resolve(root, "../kitchenjobs-backend/config/localeRegistry.generated.json")), registry, "Backend registry is stale");
assert.deepEqual(
  Object.entries(registry.locales).filter(([, config]) => config.status === "live").map(([locale]) => locale),
  ["en", "hi"],
  "English and Hindi must be the only live locales"
);
const files = readdirSync(resolve(root, "src/messages", registry.defaultLocale)).filter((file) => file.endsWith(".json")).sort();
for (const namespace of ["auth", "applications", "errors", "safety", "payments", "consent"]) assert.ok(files.includes(`${namespace}.json`), `Missing critical namespace ${namespace}`);
let count = 0;
for (const [locale, config] of Object.entries(registry.locales)) {
  assert.ok(["live", "draft", "disabled"].includes(config.status));
  assert.ok(["ltr", "rtl"].includes(config.direction));
  new Intl.Locale(config.tag);
  if (config.status !== "live") continue;
  assert.deepEqual(readdirSync(resolve(root, "src/messages", locale)).filter((file) => file.endsWith(".json")).sort(), files, `${locale}: namespaces differ`);
  for (const file of files) {
    const source = flatten(readJson(resolve(root, "src/messages", registry.defaultLocale, file)));
    const target = flatten(readJson(resolve(root, "src/messages", locale, file)));
    assert.deepEqual(Object.keys(target).sort(), Object.keys(source).sort(), `${locale}/${file}: keys differ`);
    for (const [key, message] of Object.entries(target)) {
      assert.ok(message.trim(), `${locale}/${file}:${key} is empty`);
      assert.doesNotMatch(message, /hinglish|job ke liye|profile complete karo|aapka application/i);
      try { assert.deepEqual(argumentsOf(message), argumentsOf(source[key])); }
      catch (error) { throw new Error(`${locale}/${file}:${key}: ${error.message}`); }
      count++;
    }
  }
}
const sourceFiles = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const path = resolve(directory, entry.name);
  if (entry.isDirectory()) return sourceFiles(path);
  return /\.(?:js|jsx|ts|tsx)$/.test(entry.name) && statSync(path).isFile() ? [path] : [];
});
const englishUi = flatten(readJson(resolve(root, "src/messages", registry.defaultLocale, "ui.json")));
const missingUiReferences = [];
for (const file of sourceFiles(resolve(root, "src", "components")).concat(sourceFiles(resolve(root, "src", "app")))) {
  const source = readFileSync(file, "utf8");
  assert.doesNotMatch(source, /CandidateLanguageProvider|candidatePageTranslations/, `${file}: obsolete localization provider`);
  assert.doesNotMatch(source, /(?:language|locale)\s*===\s*["']hi["']/, `${file}: language branch belongs in a catalogue or formatter`);
  assert.doesNotMatch(source, /\{\s*en\s*:\s*["'`]/, `${file}: component-level bilingual dictionary belongs in message catalogues`);
  if (/\bconst\s*\{[^}\n]*\bt\b[^}\n]*\}\s*=\s*useLanguage\(\)/u.test(source)) {
    for (const match of source.matchAll(/\bt\(\s*["']([^"']+)["']/gu)) {
      if (!Object.hasOwn(englishUi, `ui.${match[1]}`)) missingUiReferences.push(`${file}: ui.${match[1]}`);
    }
  }
}
assert.deepEqual(missingUiReferences, [], `Missing literal useLanguage message keys:\n${missingUiReferences.join("\n")}`);
console.log(`Validated ${count} messages: JSON, duplicate keys, ICU syntax/variables, namespace parity and locale adapters.`);
