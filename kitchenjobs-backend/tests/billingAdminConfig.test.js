import test from "node:test";
import assert from "node:assert/strict";
import {
  getDefaultRecruiterBillingCatalog,
  normalizeRecruiterBillingCatalog,
  quoteRecruiterCart,
} from "../utils/billingCatalogAdmin.js";

test("admin billing configuration controls the server checkout amount", () => {
  const catalog = getDefaultRecruiterBillingCatalog();
  catalog.products.jobPlans[0].monthlyAmount = 123400;
  const quote = quoteRecruiterCart([
    { type: "job_plan", planKey: "starter", billingCycle: "monthly" },
  ], catalog);
  assert.equal(quote.amount, 123400);
});

test("disabled plans cannot be purchased even with a crafted request", () => {
  const catalog = getDefaultRecruiterBillingCatalog();
  catalog.products.jobPlans[1].enabled = false;
  assert.throws(() => quoteRecruiterCart([
    { type: "job_plan", planKey: "growth", billingCycle: "monthly" },
  ], catalog), /not currently available/);
});

test("admin option lists and prices are normalized", () => {
  const catalog = normalizeRecruiterBillingCatalog({
    products: { customJob: { jobCredits: [2, 7] } },
    pricing: { jobCredit: 75000 },
  });
  assert.deepEqual(catalog.products.customJob.jobCredits, [2, 7]);
  assert.equal(catalog.pricing.jobCredit, 75000);
});
