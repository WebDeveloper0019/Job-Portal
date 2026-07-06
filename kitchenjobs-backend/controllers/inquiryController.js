import { asyncHandler } from "../utils/asyncHandler.js";
import {
  contactInquiryEmail,
  inquiryConfirmationEmail,
} from "../utils/emailTemplates.js";
import { sendEmail, sendEmailSafely } from "../utils/sendEmail.js";
import { validateInquiry } from "../utils/inquiryValidation.js";
import Inquiry from "../models/Inquiry.js";

const getInquirySource = (inquiry) =>
  inquiry.type === "sales" ? "contact_sales" : "contact_page";

const getInquiryPriority = (inquiry) => {
  if (inquiry.type === "sales") return "high";
  const text = `${inquiry.subject || ""} ${inquiry.message || ""}`.toLowerCase();
  return /payment|billing|otp|login|unable|urgent|not received|failed/.test(text)
    ? "high"
    : "normal";
};

export const submitInquiry = asyncHandler(async (req, res) => {
  const inquiry = validateInquiry(req.body);
  const recipient =
    inquiry.type === "sales"
      ? process.env.EMAIL_SALES_TO
      : process.env.EMAIL_SUPPORT_TO;

  const savedInquiry = await Inquiry.create({
    ...inquiry,
    source: getInquirySource(inquiry),
    priority: getInquiryPriority(inquiry),
    subject:
      inquiry.type === "sales"
        ? `${inquiry.companyName} hiring enquiry`
        : inquiry.subject,
    timeline: [
      {
        action: "created",
        label: "Enquiry received",
        note: "User submitted the enquiry form.",
      },
    ],
  });

  if (!recipient) {
    savedInquiry.emailDelivery.lastError = "Internal recipient email is not configured.";
    savedInquiry.timeline.push({
      action: "email_failed",
      label: "Internal email not sent",
      note: "Recipient email is not configured. Enquiry is stored in admin inbox.",
    });
    await savedInquiry.save();

    return res.status(202).json({
      success: true,
      message:
        inquiry.type === "sales"
          ? "Your enquiry has been received. Our sales team will contact you soon."
          : "Your message has been received. Our support team will contact you soon.",
      data: { inquiryId: savedInquiry._id },
    });
  }

  try {
    await sendEmail({
      to: recipient,
      subject:
        inquiry.type === "sales"
          ? `[Sales] ${inquiry.companyName} hiring enquiry`
          : `[Support] ${inquiry.subject}`,
      html: contactInquiryEmail(inquiry),
      text: `${inquiry.name} (${inquiry.email})\n\n${inquiry.message}`,
      replyTo: inquiry.email,
      tags: [{ name: "category", value: `inquiry_${inquiry.type}` }],
    });

    savedInquiry.emailDelivery.internalSentAt = new Date();
    savedInquiry.timeline.push({
      action: "email_sent",
      label: "Internal notification sent",
      note: "The KitchenJobs team was notified by email.",
    });
  } catch (error) {
    savedInquiry.emailDelivery.lastError = error.message || "Unable to send internal email.";
    savedInquiry.timeline.push({
      action: "email_failed",
      label: "Internal email failed",
      note: savedInquiry.emailDelivery.lastError,
    });
  }

  const confirmationSent = await sendEmailSafely(
    {
      to: inquiry.email,
      subject:
        inquiry.type === "sales"
          ? "We received your KitchenJobs sales enquiry"
          : "We received your KitchenJobs support request",
      html: inquiryConfirmationEmail(inquiry),
      replyTo: recipient.split(",")[0].trim(),
      tags: [{ name: "category", value: "inquiry_confirmation" }],
    },
    "inquiry confirmation"
  );

  if (confirmationSent) {
    savedInquiry.emailDelivery.confirmationSentAt = new Date();
  }

  await savedInquiry.save();

  res.status(202).json({
    success: true,
    message:
      inquiry.type === "sales"
        ? "Your enquiry has been sent to our sales team."
        : "Your message has been sent to our support team.",
    data: { inquiryId: savedInquiry._id },
  });
});
