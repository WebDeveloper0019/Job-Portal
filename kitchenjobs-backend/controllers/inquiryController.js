import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  contactInquiryEmail,
  inquiryConfirmationEmail,
} from "../utils/emailTemplates.js";
import { sendEmail, sendEmailSafely } from "../utils/sendEmail.js";
import { validateInquiry } from "../utils/inquiryValidation.js";

export const submitInquiry = asyncHandler(async (req, res) => {
  const inquiry = validateInquiry(req.body);
  const recipient =
    inquiry.type === "sales"
      ? process.env.EMAIL_SALES_TO
      : process.env.EMAIL_SUPPORT_TO;

  if (!recipient) {
    throw new ApiError(503, "Email support is temporarily unavailable.");
  }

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

  await sendEmailSafely(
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

  res.status(202).json({
    success: true,
    message:
      inquiry.type === "sales"
        ? "Your enquiry has been sent to our sales team."
        : "Your message has been sent to our support team.",
  });
});
