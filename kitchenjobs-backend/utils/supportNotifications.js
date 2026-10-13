import { createNotification } from "./createNotification.js";
import { supportTicketEmail } from "./emailTemplates.js";
import { sendEmailSafely } from "./sendEmail.js";

const siteUrl = () =>
  String(process.env.PUBLIC_SITE_URL || process.env.CLIENT_URL || "https://kitchenjobs.in").replace(/\/$/, "");

const statusLabel = (value) => String(value || "updated").replaceAll("_", " ");

export async function notifySupportCustomer({ ticket, user, kind, marker }) {
  const recipient = user?._id || ticket.user?._id || ticket.user;
  const email = user?.email || ticket.user?.email;
  const name = user?.name || ticket.user?.name || "there";
  if (!recipient) return;

  const actionUrl = `/support/requests/${ticket._id}`;
  const copy = kind === "created"
    ? {
        title: `Support request ${ticket.ticketNumber} received`,
        message: "Your request is safely in the KitchenJobs support queue. We will notify you when the team responds.",
      }
    : kind === "reply"
      ? {
          title: `New reply on ${ticket.ticketNumber}`,
          message: "KitchenJobs Support replied to your request. Open the private ticket to read the response.",
        }
      : {
          title: `${ticket.ticketNumber} is now ${statusLabel(ticket.status)}`,
          message: `The status of your support request changed to ${statusLabel(ticket.status)}.`,
        };

  const work = [];
  if (kind !== "created") {
    work.push(createNotification({
      recipient,
      type: "support_ticket",
      title: copy.title,
      message: copy.message,
      entityType: "support_ticket",
      entityId: ticket._id,
      actionUrl,
      dedupe: true,
    }));
  }

  if (email) {
    work.push(sendEmailSafely({
      to: email,
      subject: `${copy.title} | KitchenJobs`,
      html: supportTicketEmail({
        name,
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        heading: copy.title,
        message: copy.message,
        ticketUrl: `${siteUrl()}${actionUrl}`,
      }),
      tags: [{ name: "category", value: "support_ticket" }],
      idempotencyKey: `support-${kind}-${ticket._id}-${marker || ticket.status || "created"}`,
    }, `support ticket ${kind}`));
  }

  const results = await Promise.allSettled(work);
  results.forEach((result) => {
    if (result.status === "rejected") {
      console.error(`[support] Failed to create ${kind} notification:`, result.reason?.message || result.reason);
    }
  });
}
