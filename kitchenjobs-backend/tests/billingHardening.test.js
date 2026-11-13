import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { applyCandidateOffer } from "../utils/candidateBillingCatalog.js";
import { applyRecruiterAddonOffer, applyRecruiterOffer } from "../utils/billingCatalogAdmin.js";
import { calculateExtendedExpiry, isPaidPlanDowngrade } from "../utils/billingLifecycle.js";
import { buildTaxInvoice, isInvoiceEligibleStatus } from "../utils/taxInvoice.js";
import { generateInvoicePdf } from "../utils/invoicePdf.js";
import { calculateExclusiveGst, SUPPORTED_GST_RATES } from "../utils/billingTax.js";

test("renewals extend from the remaining expiry instead of discarding paid time", () => {
  const now = new Date("2026-07-17T00:00:00.000Z");
  const current = new Date("2026-08-01T00:00:00.000Z");
  assert.equal(calculateExtendedExpiry(current, 30, now).toISOString(), "2026-08-31T00:00:00.000Z");
  assert.equal(calculateExtendedExpiry(null, 30, now).toISOString(), "2026-08-16T00:00:00.000Z");
});

test("active paid plans reject immediate downgrades", () => {
  const ranks = { free: 0, pro: 1, premium: 2 };
  assert.equal(isPaidPlanDowngrade({ currentKey: "premium", requestedKey: "pro", expiresAt: "2026-08-01", ranks, now: new Date("2026-07-17") }), true);
  assert.equal(isPaidPlanDowngrade({ currentKey: "premium", requestedKey: "pro", expiresAt: "2026-07-01", ranks, now: new Date("2026-07-17") }), false);
});

test("offers are server-authoritative and can be denied by eligibility", () => {
  const candidate = {
    monthlyAmount: 19900,
    yearlyAmount: 149900,
    offer: { enabled: true, label: "Launch", campaignKey: "launch", monthlyAmount: 9900, yearlyAmount: 99900, startsAt: "2026-07-01", endsAt: "2026-08-01" },
  };
  assert.equal(applyCandidateOffer(candidate, "monthly", new Date("2026-07-17"), true).amount, 9900);
  assert.equal(applyCandidateOffer(candidate, "monthly", new Date("2026-07-17"), false).amount, 19900);
  const recruiter = { monthlyAmount: 99900, annualAmount: 999000, offer: { ...candidate.offer, monthlyAmount: 79900, annualAmount: 799000 } };
  assert.equal(applyRecruiterOffer(recruiter, "annual", new Date("2026-07-17"), true).amount, 799000);
  const addon = { enabled: true, label: "Bundle sale", monthlyDiscountPercent: 15, annualDiscountPercent: 25, startsAt: "2026-07-01", endsAt: "2026-08-01" };
  assert.deepEqual(
    applyRecruiterAddonOffer(addon, "annual", 100000, new Date("2026-07-17")),
    { originalAmount: 100000, amount: 75000, offerApplied: true, offerLabel: "Bundle sale", offerKey: "recruiter-addon-annual-25", discountPercent: 25 }
  );
  assert.equal(applyRecruiterAddonOffer(addon, "monthly", 100000, new Date("2026-09-01")).amount, 100000);
});

test("tax invoices contain immutable GST lines and only paid lifecycle states are invoice eligible", async () => {
  const transaction = {
    amount: 11800,
    currency: "inr",
    status: "paid",
    paidAt: new Date("2026-07-17"),
    providerSessionId: "KJTEST1",
    providerPaymentIntentId: "PAY1",
    planName: "Growth",
    metadata: { pricing: { originalAmount: 14000 } },
  };
  const invoice = buildTaxInvoice({
    invoiceNumber: "INV-TEST-1",
    transaction,
    accountType: "recruiter",
    billingSnapshot: { name: "Hotel Test", state: "Delhi", address: "Delhi", gstin: "07AKJPG8100A3ZQ" },
    billTo: { gstin: "07AKJPG8100A3ZQ" },
  });
  assert.equal(invoice.totals.grandTotal, 11800);
  assert.equal(invoice.totals.taxAmount, 1800);
  assert.equal(invoice.totals.cgst, 900);
  assert.equal(invoice.totals.sgst, 900);
  assert.equal(invoice.totals.discount, 2200);
  assert.equal(isInvoiceEligibleStatus("failed"), false);
  assert.equal(isInvoiceEligibleStatus("paid"), true);
  const pdf = await generateInvoicePdf(invoice);
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
});

test("new checkout pricing adds 18% GST after discounts using integer paise", () => {
  const regular = calculateExclusiveGst({ originalBaseAmount: 20000 });
  assert.deepEqual(regular, {
    schemaVersion: 2,
    taxMode: "exclusive",
    gstRate: 18,
    originalBaseAmount: 20000,
    discountAmount: 0,
    taxableAmount: 20000,
    taxAmount: 3600,
    grandTotal: 23600,
  });

  const discounted = calculateExclusiveGst({
    originalBaseAmount: 50000,
    discountedBaseAmount: 40000,
  });
  assert.equal(discounted.discountAmount, 10000);
  assert.equal(discounted.taxAmount, 7200);
  assert.equal(discounted.grandTotal, 47200);
});

test("Supreme Admin tax settings support standard GST slabs without changing calculation precision", () => {
  assert.deepEqual(SUPPORTED_GST_RATES, [0, 5, 12, 18, 28]);
  const fivePercent = calculateExclusiveGst({ originalBaseAmount: 100000, gstRate: 5 });
  assert.equal(fivePercent.taxAmount, 5000);
  assert.equal(fivePercent.grandTotal, 105000);
  assert.equal(fivePercent.gstRate, 5);
});

test("new exclusive-GST invoice uses the immutable checkout pricing snapshot", () => {
  const previousGstin = process.env.INVOICE_SUPPLIER_GSTIN;
  const previousState = process.env.INVOICE_SUPPLIER_STATE;
  process.env.INVOICE_SUPPLIER_GSTIN = "07AKJPG8100A3ZQ";
  process.env.INVOICE_SUPPLIER_STATE = "Delhi";
  try {
    const invoice = buildTaxInvoice({
      invoiceNumber: "INV-TEST-2",
      transaction: {
        amount: 23600,
        currency: "inr",
        status: "paid",
        paidAt: new Date("2026-10-21"),
        providerSessionId: "KJTEST2",
        metadata: { pricing: calculateExclusiveGst({ originalBaseAmount: 20000 }) },
      },
      accountType: "candidate",
      billingSnapshot: { name: "Test Candidate", state: "Delhi", address: "Delhi" },
    });
    assert.equal(invoice.totals.taxableAmount, 20000);
    assert.equal(invoice.totals.taxAmount, 3600);
    assert.equal(invoice.totals.grandTotal, 23600);
    assert.equal(invoice.totals.cgst, 1800);
    assert.equal(invoice.totals.sgst, 1800);
  } finally {
    if (previousGstin === undefined) delete process.env.INVOICE_SUPPLIER_GSTIN;
    else process.env.INVOICE_SUPPLIER_GSTIN = previousGstin;
    if (previousState === undefined) delete process.env.INVOICE_SUPPLIER_STATE;
    else process.env.INVOICE_SUPPLIER_STATE = previousState;
  }
});

test("billing controllers enforce settlement references, concurrency locks, queue delivery and unified candidate accounting", async () => {
  const [admin, candidate, recruiter, checkout] = await Promise.all([
    readFile(new URL("../controllers/adminController.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/candidateBillingController.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/recruiterBillingController.js", import.meta.url), "utf8"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/candidate/checkout/page.jsx", import.meta.url), "utf8"),
  ]);
  assert.match(admin, /confirmed CCAvenue refund reference/);
  assert.match(admin, /CandidateTransaction\.find\(filter\)/);
  assert.match(candidate, /processingAt/);
  assert.match(recruiter, /processingAt/);
  assert.match(candidate, /queueInvoiceDelivery/);
  assert.match(recruiter, /queueInvoiceDelivery/);
  assert.match(checkout, /yearlyPricing/);
  assert.match(checkout, /monthlyPricing/);
});

test("GST administration is Supreme-Admin-only, revision-safe and audited", async () => {
  const [routes, admin, taxPage] = await Promise.all([
    readFile(new URL("../routes/adminRoutes.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/adminController.js", import.meta.url), "utf8"),
    readFile(new URL("../../kitchenjobs-frontend/src/app/kj-ops-console/settings/tax/page.jsx", import.meta.url), "utf8"),
  ]);
  assert.match(routes, /router\.use\("\/settings", requireSupremeAdmin\)/);
  assert.match(routes, /router\.patch\("\/settings\/billing-tax", updateAdminBillingTax\)/);
  assert.match(admin, /billing_gst_rate_updated/);
  assert.match(admin, /GST_SETTINGS_CONFLICT/);
  assert.match(taxPage, /Existing invoices will remain unchanged/);
});
