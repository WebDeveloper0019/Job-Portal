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

test("role-aware AI assistant supports natural conversation and safe support handoff", async () => {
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
  assert.match(assistant, /kitchenjobs_support_handoff/);
  assert.match(assistant, /t\("assistantAiSubtitle"\)/);
  assert.match(assistant, /t\("assistantAiDisclaimer"\)/);
  assert.match(proxy, /PROXY_AI_TIMEOUT_MS/);
  assert.match(proxy, /help-articles\/assistant/);
  assert.match(englishMessages, /AI help grounded in KitchenJobs information/);
  assert.match(hindiMessages, /KitchenJobs की जानकारी पर आधारित AI सहायता/);
  assert.match(ticketForm, /Conversation added from KitchenJobs Assistant/);
  assert.match(ticketForm, /readAssistantHandoff/);
});
