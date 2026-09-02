import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
for (const [path, namespace] of [["src/components/candidate/AccessibleEasyProfileSetup.jsx", "guidedSetup"], ["src/app/candidate/profile/page.jsx", "profileEditor"]]) {
  const file = resolve(root, path);
  let source = readFileSync(file, "utf8");
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const catalogues = Object.fromEntries(["en", "hi"].map((locale) => [locale, JSON.parse(readFileSync(resolve(root, `src/messages/${locale}/${namespace}.json`), "utf8"))]));
  const edits = [];
  let index = 0;
  const add = (en, hi) => {
    const key = `option_${en.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 45)}_${index++}`;
    catalogues.en[namespace][key] = en;
    catalogues.hi[namespace][key] = hi;
    return `${namespace}.${key}`;
  };
  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const en = node.properties.find((property) => property.name?.getText(ast) === "en");
      const hi = node.properties.find((property) => property.name?.getText(ast) === "hi");
      if (en?.initializer && hi?.initializer && ts.isStringLiteral(en.initializer) && ts.isStringLiteral(hi.initializer)) {
        const key = add(en.initializer.text, hi.initializer.text);
        edits.push({start:node.getStart(ast),end:node.end,value:`{ ${node.properties.filter((property) => property !== en && property !== hi).map((property) => property.getText(ast)).concat(`messageKey: "${key}"`).join(", ")} }`});
        return;
      }
    }
    if (ts.isConditionalExpression(node) && node.condition.getText(ast) === "isHindi" && ts.isStringLiteral(node.whenTrue) && ts.isStringLiteral(node.whenFalse)) {
      if (!["hi-IN", "en-IN"].includes(node.whenTrue.text)) {
        const key = add(node.whenFalse.text, node.whenTrue.text);
        edits.push({start:node.getStart(ast),end:node.end,value:`translateMessage(language, "${key}")`});
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  for (const edit of edits.sort((a,b) => b.start-a.start)) source = source.slice(0,edit.start)+edit.value+source.slice(edit.end);
  source = source.replaceAll("localized(language, option.en, option.hi)", "translateMessage(language, option.messageKey)")
    .replaceAll("item.task?.[language] || item.task?.en", "item.task?.messageKey ? translateMessage(language, item.task.messageKey) : null");
  writeFileSync(file, source);
  for (const locale of ["en", "hi"]) writeFileSync(resolve(root, `src/messages/${locale}/${namespace}.json`), JSON.stringify(catalogues[locale], null, 2) + "\n");
  console.log(`${path}: moved ${index} option/conditional messages`);
}
