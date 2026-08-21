import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCompanyLogo } from "../utils/companyLogo.js";

test("legacy branded placeholder logos are never exposed", () => {
  assert.equal(
    normalizeCompanyLogo("/images/dashboard/company-logo1.svg"),
    ""
  );
  assert.equal(
    normalizeCompanyLogo(
      "https://kitchenjobs.in/images/dashboard/company-logo2.svg?cached=1"
    ),
    ""
  );
});

test("uploaded company logos are preserved", () => {
  const logo = "https://cdn.example.com/company/logo.webp";
  assert.equal(normalizeCompanyLogo(logo), logo);
  assert.equal(normalizeCompanyLogo(null), "");
});
