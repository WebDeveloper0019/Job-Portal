import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
test("blog categories are database-managed without automatic recreation", async () => {
  const [controller, form, categoriesPage] = await Promise.all([
    readFile(new URL("../controllers/adminController.js", import.meta.url), "utf8"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/kj-ops-console/cms/blogs/add/page.jsx", import.meta.url), "utf8"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/kj-ops-console/cms/categories/page.jsx", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(controller, /ensureInitialBlogCategories|isDefaultBlogCategory/);
  assert.doesNotMatch(form, /fallbackCategories/);
  assert.doesNotMatch(categoriesPage, /category\.isDefault|>System</);
  assert.match(categoriesPage, /onClick=\{\(\) => deleteCategory\(category\)\}/);
});

test("used categories protect post integrity while remaining editable", async () => {
  const controller = await readFile(
    new URL("../controllers/adminController.js", import.meta.url),
    "utf8"
  );
  assert.match(controller, /Move those posts to another category before deleting it/);
  assert.match(controller, /before changing its slug/);
  assert.match(controller, /You can change the category name without changing the slug/);
});
