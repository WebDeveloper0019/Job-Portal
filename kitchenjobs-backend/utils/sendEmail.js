import { Resend } from "resend";

let resendClient;

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("Email service is not configured.");
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  return resendClient;
};

const normalizeRecipients = (value) =>
  (Array.isArray(value) ? value : String(value || "").split(","))
    .map((item) => String(item).trim())
    .filter(Boolean);

export const isEmailConfigured = () =>
  Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.EMAIL_FROM?.trim()
  );

export const sendEmail = async ({
  to,
  subject,
  html,
  text,
  replyTo,
  from = process.env.EMAIL_FROM,
  tags,
}) => {
  const recipients = normalizeRecipients(to);

  if (!isEmailConfigured()) {
    throw new Error("Email service is not configured.");
  }

  if (!recipients.length || !subject || (!html && !text)) {
    throw new Error("Email recipient, subject and content are required.");
  }

  const { data, error } = await getResendClient().emails.send({
    from: from.trim(),
    to: recipients,
    subject,
    html,
    text,
    replyTo: replyTo?.trim() || undefined,
    tags,
  });

  if (error) {
    throw new Error(error.message || "Resend could not deliver the email.");
  }

  return data;
};

export const sendEmailSafely = async (message, context = "transactional email") => {
  try {
    return await sendEmail(message);
  } catch (error) {
    console.error(`[email] Failed to send ${context}:`, error.message);
    return null;
  }
};
