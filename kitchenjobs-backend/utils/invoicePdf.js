import PDFDocument from "pdfkit";

const money = (paise) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(paise || 0) / 100);

export const generateInvoicePdf = (invoice) => new Promise((resolve, reject) => {
  const doc = new PDFDocument({ size: "A4", margin: 44, info: { Title: `Invoice ${invoice.invoiceNumber}` } });
  const chunks = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  doc.on("end", () => resolve(Buffer.concat(chunks)));
  doc.on("error", reject);

  doc.fillColor("#f97316").fontSize(22).text("KitchenJobs.in Tax Invoice");
  doc.moveDown(0.5).fillColor("#111827").fontSize(10)
    .text(`Invoice: ${invoice.invoiceNumber}`)
    .text(`Issue date: ${new Date(invoice.issueDate).toLocaleDateString("en-IN")}`)
    .text(`Order: ${invoice.orderId || "-"}`);

  doc.moveDown().fontSize(12).text("Supplier", { underline: true });
  doc.fontSize(9).text(invoice.supplier.name).text(invoice.supplier.address)
    .text(`GSTIN: ${invoice.supplier.gstin || "-"}`)
    .text(`State code: ${invoice.supplier.stateCode || "-"}`);

  doc.moveDown().fontSize(12).text("Bill to", { underline: true });
  doc.fontSize(9).text(invoice.customer.name).text(invoice.customer.address || "-")
    .text(`${invoice.customer.email || "-"} | ${invoice.customer.phone || "-"}`)
    .text(`GSTIN: ${invoice.customer.gstin || "Unregistered/B2C"}`)
    .text(`Place of supply: ${invoice.placeOfSupply.state} (${invoice.placeOfSupply.stateCode || "-"})`);

  const item = invoice.lineItems[0];
  doc.moveDown().fontSize(12).text("Service details", { underline: true });
  doc.fontSize(9)
    .text(`${item.description} | SAC ${item.sac}`)
    .text(`Original amount: ${money(item.originalAmount)}`)
    .text(`Discount: ${money(item.discount)}`)
    .text(`Taxable value: ${money(item.taxableAmount)}`)
    .text(`CGST: ${money(item.cgst)}  SGST: ${money(item.sgst)}  IGST: ${money(item.igst)}`)
    .moveDown(0.5).fontSize(14).text(`Grand total: ${money(invoice.totals.grandTotal)}`, { align: "right" });

  doc.moveDown(2).fontSize(8).fillColor("#6b7280")
    .text(invoice.notes)
    .text("This document is generated electronically and does not require a physical signature.");
  doc.end();
});
