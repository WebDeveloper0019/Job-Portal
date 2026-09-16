import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const source = (relativePath) =>
  readFile(new URL(relativePath, import.meta.url), "utf8");

test("blog authoring accepts English once and removes manual Hindi fields", async () => {
  const page = await source("../app/kj-ops-console/cms/blogs/add/page.jsx");
  assert.match(page, /Write once in English/);
  assert.doesNotMatch(page, /Hindi translation|hiTitle|hiExcerpt|hiContent|hiFaqs/);
});

test("blog authoring provides a visual editor and reader preview", async () => {
  const [page, editor] = await Promise.all([
    source("../app/kj-ops-console/cms/blogs/add/page.jsx"),
    source("../components/admin/RichBlogEditor.jsx"),
  ]);
  assert.match(page, /<RichBlogEditor/);
  assert.match(page, /<BlogPreview/);
  assert.match(page, /<MarkdownArticle content=\{form\.content\}/);
  assert.match(editor, /contentEditable/);
  assert.match(editor, /document\.execCommand/);
});
