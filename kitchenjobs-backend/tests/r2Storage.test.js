import test from "node:test";
import assert from "node:assert/strict";

test("signed file commands can override browser preview and download headers", async () => {
  process.env.R2_PRIVATE_BUCKET ||= "kitchenjobs-private-test";
  const { buildR2GetObjectCommand } = await import("../utils/r2Storage.js");

  const preview = buildR2GetObjectCommand("verification/example.pdf", {
    access: "private",
    responseContentDisposition: 'inline; filename="verification.pdf"',
    responseContentType: "application/pdf",
  });
  assert.equal(
    preview.input.ResponseContentDisposition,
    'inline; filename="verification.pdf"'
  );
  assert.equal(preview.input.ResponseContentType, "application/pdf");

  const download = buildR2GetObjectCommand("resumes/example.pdf", {
    access: "private",
    responseContentDisposition: 'attachment; filename="candidate-resume.pdf"',
  });
  assert.equal(
    download.input.ResponseContentDisposition,
    'attachment; filename="candidate-resume.pdf"'
  );
});
