import AdminAssignment from "../models/AdminAssignment.js";
import { createNotification } from "./createNotification.js";

export async function notifySupportTeam({ ticket, user, kind }) {
  const assignments = await AdminAssignment.find({
    status: "active",
    $or: [{ isOwner: true }, { modules: "support" }],
  }).select("adminUser").lean();
  const recipients = [...new Set(assignments.map((item) => String(item.adminUser || "")).filter(Boolean))];
  if (!recipients.length) return;

  const name = user?.name || "A customer";
  const copy = kind === "created"
    ? { title: `New support request ${ticket.ticketNumber}`, message: `${name} created: ${ticket.subject}` }
    : kind === "reopened"
      ? { title: `${ticket.ticketNumber} reopened`, message: `${name} reopened this support request.` }
      : { title: `Customer replied to ${ticket.ticketNumber}`, message: `${name} sent a new reply.` };

  await Promise.allSettled(recipients.map((recipient) => createNotification({
    recipient,
    type: "support_ticket",
    title: copy.title,
    message: copy.message,
    entityType: "support_ticket",
    entityId: ticket._id,
    actionUrl: `/kj-ops-console/support/tickets/${ticket._id}`,
    dedupe: true,
  })));
}
