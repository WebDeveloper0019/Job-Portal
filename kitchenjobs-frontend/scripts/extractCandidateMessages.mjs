// One-time, syntax-aware migration. Leaves non-equivalent interpolation expressions
// for manual review instead of guessing or changing application data handling.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import ts from "typescript";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const targets = [
  ["src/components/candidate/AccessibleEasyProfileSetup.jsx", "guidedSetup", "localized", 1],
  ["src/app/candidate/profile/page.jsx", "profileEditor", "localized", 0],
  ["src/app/candidate/resume/page.jsx", "resumeEditor", "resumeLocaleText", 1],
];
for (const [path, namespace, helper, offset] of targets) {
  const file = resolve(root, path);
  let source = readFileSync(file, "utf8");
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const messages = { en: {}, hi: {} };
  const edits = [];
  let skipped = 0;
  const getText = (node, expressions) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (!ts.isTemplateExpression(node)) return null;
    let result = node.head.text;
    for (const span of node.templateSpans) {
      const value = span.expression.getText(ast);
      if (!expressions.includes(value)) expressions.push(value);
      result += `{value${expressions.indexOf(value)}}${span.literal.text}`;
    }
    return result;
  };
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === helper) {
      const expressions = [];
      const en = getText(node.arguments[offset], expressions);
      const hi = getText(node.arguments[offset + 1], expressions);
      const variables = (text) => [...String(text).matchAll(/\{value\d+\}/g)].map((match) => match[0]).sort().join(",");
      if (en === null || hi === null || variables(en) !== variables(hi)) { skipped++; ts.forEachChild(node, visit); return; }
      const stem = en.replace(/\{[^}]+\}/g, " ").toLowerCase().match(/[a-z0-9]+/g)?.slice(0, 5).join("_") || "label";
      const key = `${stem}_${createHash("sha256").update(en + hi).digest("hex").slice(0, 6)}`;
      messages.en[key] = en;
      messages.hi[key] = hi;
      const locale = offset ? node.arguments[0].getText(ast) : "language";
      const values = expressions.length ? `, { ${expressions.map((value, index) => `value${index}: ${value}`).join(", ")} }` : "";
      edits.push({ start: node.getStart(ast), end: node.end, value: `translateMessage(${locale}, "${namespace}.${key}"${values})` });
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  if (!edits.length) continue;
  if (!skipped) {
    const removeHelper = (node) => {
      if (ts.isFunctionDeclaration(node) && node.name?.text === helper) edits.push({start:node.getStart(ast),end:node.end,value:""});
      if (ts.isVariableStatement(node) && node.declarationList.declarations.length === 1 && node.declarationList.declarations[0].name.getText(ast) === helper) edits.push({start:node.getStart(ast),end:node.end,value:""});
      ts.forEachChild(node, removeHelper);
    };
    removeHelper(ast);
  }
  for (const edit of edits.sort((a, b) => b.start - a.start)) source = source.slice(0, edit.start) + edit.value + source.slice(edit.end);
  source = source.replace(/(["']use client["'];)/, '$1\n\nimport { translateMessage } from "@/i18n/translateMessage";');
  for (const locale of ["en", "hi"]) writeFileSync(resolve(root, `src/messages/${locale}/${namespace}.json`), JSON.stringify({ [namespace]: messages[locale] }, null, 2) + "\n");
  writeFileSync(file, source);
  console.log(`${path}: extracted ${Object.keys(messages.en).length} messages; ${skipped} require manual review.`);
}
