import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("candidate and recruiter support navigation exposes ticket unread badges", async () => {
  const [candidate, recruiter, recruiterMobile, mobileBottom, badge] = await Promise.all([
    read("../components/candidate/CandidateHeader.jsx"),
    read("../components/recruiters/RecruiterHeader.jsx"),
    read("../components/recruiters/RecruiterMobileNav.jsx"),
    read("../components/common/Navbar/MobileBottomNav.jsx"),
    read("../components/support/SupportUnreadBadge.jsx"),
  ]);

  for (const source of [candidate, recruiter, recruiterMobile, mobileBottom]) {
    assert.match(source, /SupportUnreadBadge/);
  }
  assert.match(badge, /type=support_ticket/);
  assert.match(badge, /SUPPORT_NOTIFICATIONS_READ_EVENT/);
});

test("support conversation shows progress and clears reply badges when opened", async () => {
  const conversation = await read("../components/support/SupportTicketConversation.jsx");
  assert.match(conversation, /Request progress/);
  assert.match(conversation, /Submitted.*Assigned.*In progress.*Waiting for you.*Resolved/s);
  assert.match(conversation, /SUPPORT_NOTIFICATIONS_READ_EVENT/);
});

test("role-aware guided assistant supports safe support handoff without AI claims", async () => {
  const [assistant, template, ticketForm, proxy, englishMessages, hindiMessages] = await Promise.all([
    read("../components/support/KitchenJobsAssistant.jsx"),
    read("../app/template.jsx"),
    read("../components/support/NewSupportTicketForm.jsx"),
    read("../app/api/proxy/[...path]/route.js"),
    read("../messages/en/ui.json"),
    read("../messages/hi/ui.json"),
  ]);

  assert.match(template, /<KitchenJobsAssistant\s*\/>/);
  assert.match(assistant, /apiFetch\("\/help-articles\/assistant"/);
  assert.match(assistant, /apiFetch\("\/site-settings"\)/);
  assert.match(assistant, /chatbotEnabled !== true/);
  assert.match(assistant, /history: previous/);
  assert.match(assistant, /messages\.slice\(-6\)/);
  assert.match(assistant, /window\.SpeechRecognition \|\| window\.webkitSpeechRecognition/);
  assert.match(assistant, /<textarea/);
  assert.match(assistant, /function TypingText/);
  assert.match(assistant, /prefers-reduced-motion: reduce/);
  assert.match(assistant, /animate-bounce/);
  assert.match(assistant, /role="status"/);
  assert.match(assistant, /kitchenjobs_support_handoff/);
  assert.match(assistant, /source: "kitchenjobs_assistant"/);
  assert.match(ticketForm, /draft\?\.source !== "kitchenjobs_assistant"/);
  assert.match(assistant, /t\("guidedAssistantSubtitle"\)/);
  assert.match(assistant, /t\("guidedAssistantDisclaimer"\)/);
  assert.match(proxy, /PROXY_AI_TIMEOUT_MS/);
  assert.match(proxy, /help-articles\/assistant/);
  assert.match(englishMessages, /Guided help from verified KitchenJobs information/);
  assert.match(hindiMessages, /सत्यापित KitchenJobs जानकारी से निर्देशित सहायता/);
  assert.match(ticketForm, /Conversation added from KitchenJobs Assistant/);
  assert.match(ticketForm, /readAssistantHandoff/);
});

test("support operations expose filters, assignment, SLA and measurable feedback", async () => {
  const [inbox, adminTicket, customerTicket, article, feedback] = await Promise.all([
    read("../app/kj-ops-console/support/tickets/page.jsx"),
    read("../app/kj-ops-console/support/tickets/[ticketId]/page.jsx"),
    read("../components/support/SupportTicketConversation.jsx"),
    read("../app/help-center/[slug]/page.jsx"),
    read("../components/support/HelpArticleFeedback.jsx"),
  ]);
  assert.match(inbox, /All priorities/);
  assert.match(inbox, /All departments/);
  assert.match(inbox, /Assigned to me/);
  assert.match(inbox, /Previous/);
  assert.match(inbox, /First response/);
  assert.match(adminTicket, /supportAgentId/);
  assert.match(adminTicket, /Service deadlines/);
  assert.match(customerTicket, /How was your support experience/);
  assert.match(customerTicket, /\/rating/);
  assert.match(article, /HelpArticleFeedback/);
  assert.match(feedback, /\/helpful/);
});
