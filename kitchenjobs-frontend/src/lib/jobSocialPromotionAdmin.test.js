import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("recruiter job forms provide explicit social-promotion permission", async () => {
  const [createPage, editPage] = await Promise.all([
    read("../app/recruiter/jobs/new/page.jsx"),
    read("../app/recruiter/jobs/[jobId]/edit/page.jsx"),
  ]);
  for (const page of [createPage, editPage]) {
    assert.match(page, /socialPromotionAllowed/);
    assert.match(page, /Allow KitchenJobs/);
    assert.match(page, /Private recruiter contact/);
  }
});

test("admin job review provides manual LinkedIn sharing and confirmed history", async () => {
  const page = await read("../app/kj-ops-console/jobs/all/[id]/page.jsx");
  assert.match(page, /Copy and open LinkedIn/);
  assert.match(page, /Published LinkedIn post URL/);
  assert.match(page, /Record published post/);
  assert.match(page, /opening the share screen alone is not counted as published/i);
});
