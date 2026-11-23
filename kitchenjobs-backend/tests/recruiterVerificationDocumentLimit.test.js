import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");

test("recruiter verification limits other documents to five on the server", async () => {
  const controller = await source("../controllers/recruiterController.js");

  assert.match(controller, /MAX_OTHER_VERIFICATION_DOCUMENTS = 5/);
  assert.match(controller, /OTHER_DOCUMENT_LIMIT_REACHED/);
  assert.match(controller, /\$filter:[\s\S]*\$ifNull:[\s\S]*documentType/);
  assert.match(controller, /Recruiter\.findOneAndUpdate\([\s\S]*verification\.documents/);
  assert.match(controller, /deleteFromR2\(uploadedFile\.key\)/);
});

test("legacy recruiters must remove excess other documents before submission", async () => {
  const controller = await source("../controllers/recruiterController.js");

  assert.match(controller, /OTHER_DOCUMENT_LIMIT_EXCEEDED/);
  assert.match(controller, /Delete \$\{[\s\S]*other document/);
  assert.match(controller, /fieldErrors:[\s\S]*otherDocuments/);
});
