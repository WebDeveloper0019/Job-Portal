// Route adapters preserve the existing page modules and their auth/data boundaries.
// Unprefixed URLs are compatibility redirects in proxy.js, not a second locale system.
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../src/app");
const roots = new Set("candidate jobs internships companies career-guide resume-tips interview-tips blog contact notifications login register forgot-password reset-password verify-email create-password help-center privacy-policy terms-conditions cookie-policy fraud-alert".split(" "));
const visit = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? visit(resolve(directory, entry.name)) : [resolve(directory, entry.name)]);
const files = [...readdirSync(root).filter((name) => /^page\.[jt]sx?$/.test(name)).map((name) => resolve(root, name)), ...readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory() && roots.has(entry.name)).flatMap((entry) => visit(resolve(root, entry.name)))];
let count = 0;
for (const file of files) {
  if (!/[/\\](?:page|layout|loading|error|not-found)\.[jt]sx?$/.test(file)) continue;
  const source = readFileSync(file, "utf8");
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const exports = ["default"];
  const config = [];
  for (const statement of ast.statements) {
    if (!statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === "generateMetadata") exports.push("generateMetadata");
    if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.text === "metadata") exports.push("metadata");
      else if (["dynamic", "revalidate", "fetchCache", "runtime", "preferredRegion", "maxDuration"].includes(declaration.name.text)) config.push(`export const ${declaration.getText(ast)};`);
    }
  }
  const path = relative(root, file).replaceAll("\\", "/");
  const target = resolve(root, "[locale]", path);
  mkdirSync(dirname(target), { recursive: true });
  const client = /^\s*["']use client["']/.test(source) ? '"use client";\n' : "";
  writeFileSync(target, `${client}// Shared implementation; legacy URLs redirect here.\nexport { ${exports.join(", ")} } from "@/app/${path.replace(/\.[jt]sx?$/, "")}";\n${config.join("\n")}\n`);
  count++;
}
console.log(`Created ${count} localized route adapters.`);
