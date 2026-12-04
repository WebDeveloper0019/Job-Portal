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

test("blog authoring provides a maintained rich editor and reader preview", async () => {
  const [page, editor, renderer] = await Promise.all([
    source("../app/kj-ops-console/cms/blogs/add/page.jsx"),
    source("../components/admin/RichBlogEditor.jsx"),
    source("../components/blog/MarkdownArticle.jsx"),
  ]);
  assert.match(page, /<RichBlogEditor/);
  assert.match(page, /<BlogPreview/);
  assert.match(page, /<MarkdownArticle content=\{form\.content\}/);
  assert.match(editor, /useEditor/);
  assert.match(editor, /immediatelyRender: false/);
  assert.match(editor, /levels: \[1, 2, 3, 4, 5, 6\]/);
  assert.match(editor, /insertTable/);
  assert.match(editor, /toggleTaskList/);
  assert.match(editor, /onUploadImage/);
  assert.doesNotMatch(editor, /document\.execCommand/);
  assert.match(renderer, /codeBlock/);
  assert.match(renderer, /type === "table"/);
  assert.match(renderer, /type === "tasks"/);
});

test("blog cards fill their frames while article content stays uncropped", async () => {
  const [listing, article, form, renderer] = await Promise.all([
    source("../app/blog/page.jsx"),
    source("../app/blog/[slug]/page.jsx"),
    source("../app/kj-ops-console/cms/blogs/add/page.jsx"),
    source("../components/blog/MarkdownArticle.jsx"),
  ]);
  assert.match(listing, /object-cover/);
  assert.match(article, /object-cover/);
  assert.match(article, /aspect-video/);
  for (const file of [form, renderer]) {
    assert.match(file, /object-contain/);
  }
  assert.match(article, /text-slate-600 transition hover:text-orange-600/);
  assert.match(article, /uppercase tracking-wide text-orange-700/);
});

test("blog authoring includes technical SEO controls and live previews", async () => {
  const page = await source("../app/kj-ops-console/cms/blogs/add/page.jsx");
  assert.match(page, /SEO readiness/);
  assert.match(page, /not publishing progress/);
  assert.match(page, /Focus keyword/);
  assert.match(page, /Custom canonical URL/);
  assert.match(page, /robotsIndex/);
  assert.match(page, /Google preview/);
});

test("blog authoring exposes exact validation limits and permanent deletion", async () => {
  const [form, list, validation] = await Promise.all([
    source("../app/kj-ops-console/cms/blogs/add/page.jsx"),
    source("../app/kj-ops-console/cms/blogs/page.jsx"),
    source("./blogFormValidation.js"),
  ]);
  assert.match(form, /fieldErrors/);
  assert.match(validation, /excerpt: 320/);
  assert.match(list, /Permanently delete blog/);
  assert.match(list, /method: "DELETE"/);
});

test("published articles require and display accountable editorial review", async () => {
  const [form, article, seo] = await Promise.all([
    source("../app/kj-ops-console/cms/blogs/add/page.jsx"),
    source("../app/blog/[slug]/page.jsx"),
    source("./publicContentSeo.js"),
  ]);
  assert.match(form, /Editorial responsibility/);
  assert.match(form, /editorialReviewerName/);
  assert.match(form, /originalWorkConfirmed/);
  assert.match(form, /Supporting sources/);
  assert.match(form, /National Career Service/);
  assert.match(form, /1600 × 900 px/);
  assert.match(article, /editorial\.authorName/);
  assert.match(article, /editorial\.reviewerName/);
  assert.match(article, /editorial\.sources/);
  assert.match(article, /noopener noreferrer/);
  assert.match(seo, /reviewedBy/);
  assert.match(seo, /citation/);
});

test("blog cover uploads use the multipart timeout and reject incomplete storage responses", async () => {
  const [form, apiClient] = await Promise.all([
    source("../app/kj-ops-console/cms/blogs/add/page.jsx"),
    source("./apiClient.js"),
  ]);
  assert.match(apiClient, /DEFAULT_UPLOAD_REQUEST_TIMEOUT_MS = 45000/);
  assert.match(apiClient, /hasFormData \? DEFAULT_UPLOAD_REQUEST_TIMEOUT_MS/);
  assert.match(form, /if \(!coverImage\?\.url \|\| !coverImage\?\.key\)/);
  assert.match(form, /event\.target\.value = ""/);
});
