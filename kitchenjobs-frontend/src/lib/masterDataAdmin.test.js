import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const pageSource = () =>
  readFile(
    new URL("../app/kj-ops-console/settings/master-data/page.jsx", import.meta.url),
    "utf8"
  );

test("Master Data explains its operational use and contains its wide records table", async () => {
  const page = await pageSource();
  assert.match(page, /const \[type, setType\] = useState\("all"\)/);
  assert.match(page, /candidate profiles, resumes, recruiter job posts/);
  assert.match(page, /xl:grid-cols-\[minmax\(300px,350px\)_minmax\(0,1fr\)\]/);
  assert.match(page, /max-h-\[70vh\].*overflow-auto/);
  assert.match(page, /thead className="sticky top-0 z-10"/);
  assert.match(page, /table-fixed/);
  assert.doesNotMatch(page, /min-w-\[820px\]/);
});

test("Master Data pagination exposes every record instead of only the first fifty", async () => {
  const page = await pageSource();
  assert.match(page, /page: String\(page\)/);
  assert.match(page, />Previous</);
  assert.match(page, />Next</);
  assert.match(page, /pagination\.totalPages/);
});
