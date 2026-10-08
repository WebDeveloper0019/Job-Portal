import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");

test("candidate checkout explains invalid billing fields before gateway redirect", async () => {
  const [checkout, english, hindi] = await Promise.all([
    source("../app/candidate/checkout/page.jsx"),
    source("../messages/en/ui.json"),
    source("../messages/hi/ui.json"),
  ]);

  assert.match(checkout, /<form noValidate onSubmit=\{pay\}/);
  assert.match(checkout, /element\.required && !element\.checkValidity\(\)/);
  assert.match(checkout, /completeBillingFields/);
  assert.match(checkout, /scrollIntoView\(\{ behavior: "smooth", block: "center" \}\)/);
  assert.match(english, /CCAvenue's secure payment page/);
  assert.match(hindi, /CCAvenue के सुरक्षित भुगतान पेज/);
});
