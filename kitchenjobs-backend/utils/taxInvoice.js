const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const STATE_CODES = {
  "andaman and nicobar islands": "35", "andhra pradesh": "37", "arunachal pradesh": "12",
  assam: "18", bihar: "10", chandigarh: "04", chhattisgarh: "22",
  "dadra and nagar haveli and daman and diu": "26", delhi: "07", goa: "30",
  gujarat: "24", haryana: "06", "himachal pradesh": "02", "jammu and kashmir": "01",
  jharkhand: "20", karnataka: "29", kerala: "32", ladakh: "38",
  lakshadweep: "31", "madhya pradesh": "23", maharashtra: "27", manipur: "14",
  meghalaya: "17", mizoram: "15", nagaland: "13", odisha: "21", puducherry: "34",
  punjab: "03", rajasthan: "08", "tamil nadu": "33", telangana: "36",
  tripura: "16", "uttar pradesh": "09", uttarakhand: "05", "west bengal": "19",
};

const text = (value, max = 250) => String(value || "").trim().slice(0, max);
const paise = (value) => Math.max(0, Math.round(Number(value || 0)));
const gstin = (value) => {
  const normalized = text(value, 15).toUpperCase();
  return GSTIN_PATTERN.test(normalized) ? normalized : "";
};
const stateCode = (state, gstNumber = "") =>
  gstin(gstNumber).slice(0, 2) || STATE_CODES[text(state).toLowerCase()] || "";

export const addressText = (address) => {
  if (!address) return "";
  if (typeof address === "string") return text(address, 500);
  return [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.pincode || address.postalCode,
    address.country,
  ].map((part) => text(part, 120)).filter(Boolean).join(", ");
};

export const buildTaxInvoice = ({
  invoiceNumber,
  transaction,
  accountType,
  billTo,
  billingSnapshot,
  description,
}) => {
  const amount = paise(transaction.amount);
  const originalAmount = Math.max(amount, paise(transaction.metadata?.pricing?.originalAmount || amount));
  const discount = Math.max(0, originalAmount - amount);
  const rate = Math.max(0, Math.min(50, Number(process.env.INVOICE_GST_RATE || 18)));
  const taxableAmount = rate > 0 ? Math.round((amount * 100) / (100 + rate)) : amount;
  const taxAmount = amount - taxableAmount;
  const supplierGstin = gstin(process.env.INVOICE_SUPPLIER_GSTIN || "07AKJPG8100A3ZQ");
  const supplierStateCode = stateCode(process.env.INVOICE_SUPPLIER_STATE || "Delhi", supplierGstin);
  const customerGstin = accountType === "recruiter"
    ? gstin(billTo?.gstin || billTo?.gst || "")
    : "";
  const customerState = text(billingSnapshot?.state || billTo?.state || billTo?.address?.state);
  const customerStateCode = stateCode(customerState, customerGstin);
  const interstate = Boolean(customerStateCode && supplierStateCode && customerStateCode !== supplierStateCode);
  const igst = interstate ? taxAmount : 0;
  const cgst = interstate ? 0 : Math.floor(taxAmount / 2);
  const sgst = interstate ? 0 : taxAmount - cgst;
  const issuedAt = transaction.paidAt || new Date();

  return {
    schemaVersion: 1,
    invoiceNumber,
    invoiceType: customerGstin ? "B2B tax invoice" : "B2C tax invoice",
    issueDate: issuedAt,
    supplyDate: issuedAt,
    orderId: transaction.providerSessionId,
    paymentReference: transaction.providerPaymentIntentId || "",
    paymentStatus: transaction.status,
    currency: transaction.currency || "inr",
    accountType,
    supplier: {
      name: text(process.env.INVOICE_SUPPLIER_NAME || "BRAND COEUS c/o Rajeev Goyal"),
      address: text(process.env.INVOICE_SUPPLIER_ADDRESS || "199-A East Azad Nagar, Street No-10, Delhi 110051, India", 500),
      state: text(process.env.INVOICE_SUPPLIER_STATE || "Delhi"),
      stateCode: supplierStateCode,
      gstin: supplierGstin,
      email: text(process.env.INVOICE_SUPPLIER_EMAIL || "support@kitchenjobs.in"),
    },
    customer: {
      name: text(billingSnapshot?.name || billTo?.name || (accountType === "candidate" ? "Candidate" : "Recruiter")),
      email: text(billingSnapshot?.email || billTo?.email),
      phone: text(billingSnapshot?.phone || billTo?.phone),
      address: addressText(billingSnapshot?.address || billingSnapshot || billTo?.address),
      city: text(billingSnapshot?.city || billTo?.address?.city),
      state: customerState,
      stateCode: customerStateCode,
      postalCode: text(billingSnapshot?.postalCode || billingSnapshot?.pincode || billTo?.address?.pincode),
      country: text(billingSnapshot?.country || billTo?.address?.country || "India"),
      gstin: customerGstin,
    },
    placeOfSupply: {
      state: customerState || "Not provided",
      stateCode: customerStateCode,
      interstate,
    },
    lineItems: [{
      description: text(description || transaction.planName || "KitchenJobs membership", 180),
      sac: text(process.env.INVOICE_SAC_CODE || "998313", 12),
      quantity: 1,
      originalAmount,
      discount,
      taxableAmount,
      gstRate: rate,
      cgst,
      sgst,
      igst,
      total: amount,
    }],
    totals: {
      originalAmount,
      discount,
      taxableAmount,
      cgst,
      sgst,
      igst,
      taxAmount,
      grandTotal: amount,
    },
    notes: "System-generated tax invoice. Amounts are stored in paise and include applicable GST.",
  };
};

export const isInvoiceEligibleStatus = (status) =>
  ["paid", "refund_requested", "refund_pending", "refunded", "refund_rejected"].includes(String(status));
