import { sendEmail } from "./sendEmail.js";
import { generateInvoicePdf } from "./invoicePdf.js";

const escapeHtml = (value) => String(value ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

const rupees = (paise) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(paise || 0) / 100);

export const sendInvoiceEmail = async ({ to, invoice, accountType }) => {
  if (!to || !invoice?.invoiceNumber) return null;
  const recruiter = accountType === "recruiter";
  const gstRows = recruiter ? `
    <p><strong>Supplier GSTIN:</strong> ${escapeHtml(invoice.supplier?.gstin || "-")}</p>
    <p><strong>Customer GSTIN:</strong> ${escapeHtml(invoice.customer?.gstin || "Not provided")}</p>
  ` : "";
  const pdf = await generateInvoicePdf(invoice);
  return sendEmail({
    to,
    subject: `Your KitchenJobs invoice ${invoice.invoiceNumber}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;color:#111827">
        <h1 style="color:#f97316">Payment received</h1>
        <p>Thank you for your KitchenJobs purchase. Your invoice details are below.</p>
        <div style="border:1px solid #fed7aa;border-radius:16px;padding:20px">
          <p><strong>Invoice:</strong> ${escapeHtml(invoice.invoiceNumber)}</p>
          <p><strong>Service:</strong> ${escapeHtml(invoice.lineItems?.[0]?.description || "-")}</p>
          <p><strong>Order:</strong> ${escapeHtml(invoice.orderId || "-")}</p>
          <p><strong>Amount paid:</strong> ${escapeHtml(rupees(invoice.totals?.grandTotal))}</p>
          <p><strong>Billed to:</strong> ${escapeHtml(invoice.customer?.name || "-")}</p>
          ${gstRows}
        </div>
        <p style="color:#6b7280;font-size:13px">This is a system-generated invoice from KitchenJobs.in.</p>
      </div>`,
    text: `KitchenJobs invoice ${invoice.invoiceNumber}\nService: ${invoice.lineItems?.[0]?.description || "-"}\nOrder: ${invoice.orderId || "-"}\nAmount paid: ${rupees(invoice.totals?.grandTotal)}`,
    tags: [{ name: "type", value: `${accountType}_invoice` }],
    idempotencyKey: `${accountType}-invoice-${invoice.invoiceNumber}`,
    attachments: [{
      filename: `${invoice.invoiceNumber}.pdf`,
      content: pdf.toString("base64"),
    }],
  });
};
