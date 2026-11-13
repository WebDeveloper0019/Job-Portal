import SiteSettings from "../models/SiteSettings.js";

const paise = (value) => Math.max(0, Math.round(Number(value || 0)));
export const SUPPORTED_GST_RATES = Object.freeze([0, 5, 12, 18, 28]);

export const getBillingGstRate = () => {
  const configured = Number(process.env.INVOICE_GST_RATE ?? 18);
  return Number.isFinite(configured) ? Math.max(0, Math.min(50, configured)) : 18;
};
export const loadBillingTaxSettings = async () => {
  const settings = await SiteSettings.findOne({ key: "default" })
    .select("billingTax")
    .lean();
  const storedRate = Number(settings?.billingTax?.gstRate);
  return {
    gstRate: SUPPORTED_GST_RATES.includes(storedRate) ? storedRate : getBillingGstRate(),
    taxMode: "exclusive",
    revision: Math.max(1, Number(settings?.billingTax?.revision || 1)),
    changedAt: settings?.billingTax?.changedAt || null,
    source: SUPPORTED_GST_RATES.includes(storedRate) ? "admin" : "environment",
  };
};

/**
 * Catalog prices are base prices excluding GST. Discounts reduce the taxable
 * value before tax. All calculations use integer paise so the gateway,
 * transaction ledger and invoice can never disagree because of float maths.
 */
export const calculateExclusiveGst = ({
  originalBaseAmount,
  discountedBaseAmount = originalBaseAmount,
  gstRate = getBillingGstRate(),
} = {}) => {
  const originalAmount = paise(originalBaseAmount);
  const taxableAmount = Math.min(originalAmount, paise(discountedBaseAmount));
  const discountAmount = originalAmount - taxableAmount;
  const rate = Math.max(0, Math.min(50, Number(gstRate || 0)));
  const taxAmount = Math.round((taxableAmount * rate) / 100);

  return {
    schemaVersion: 2,
    taxMode: "exclusive",
    gstRate: rate,
    originalBaseAmount: originalAmount,
    discountAmount,
    taxableAmount,
    taxAmount,
    grandTotal: taxableAmount + taxAmount,
  };
};

export const addExclusiveGstToQuote = (quote = {}) => {
  const pricing = calculateExclusiveGst({
    originalBaseAmount: quote.originalAmount ?? quote.amount,
    discountedBaseAmount: quote.amount,
    gstRate: quote.gstRate ?? getBillingGstRate(),
  });
  return {
    ...quote,
    baseAmount: pricing.taxableAmount,
    taxAmount: pricing.taxAmount,
    totalAmount: pricing.grandTotal,
    gstRate: pricing.gstRate,
    taxMode: pricing.taxMode,
  };
};
