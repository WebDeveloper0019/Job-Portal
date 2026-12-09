import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import HelpArticle from "../models/HelpArticle.js";
import SupportTicket from "../models/SupportTicket.js";
import Notification from "../models/Notification.js";
import { assistantAction, detectAssistantIntent, extractAssistantJobSearch, guidedAssistantReply, socialAssistantReply } from "../controllers/helpArticleController.js";

test("support chatbot treats greetings as conversation instead of unrelated article searches", () => {
  const greeting = socialAssistantReply({ message: "hello buddy", language: "en", role: "candidate" });
  const friendly = socialAssistantReply({ message: "nice to meet you", language: "en", role: "candidate" });
  const hindi = socialAssistantReply({ message: "नमस्ते", language: "hi", role: "candidate" });
  assert.match(greeting.answer, /Hello!/);
  assert.match(friendly.answer, /Nice to meet you too!/);
  assert.match(hindi.answer, /नमस्ते/);
  assert.equal(socialAssistantReply({ message: "My payment is pending", language: "en", role: "candidate" }), null);
});

test("guided support recognizes core intents without recommending unrelated articles", () => {
  assert.equal(detectAssistantIntent({ message: "let me hep me to find a job", role: "candidate" }), "job_search");
  assert.equal(detectAssistantIntent({ message: "payment deducted but plan not active", role: "candidate" }), "payment");
  assert.equal(detectAssistantIntent({ message: "fake recruiter asks for OTP", role: "candidate" }), "safety");

  const fallback = guidedAssistantReply({
    intent: "job_search",
    language: "en",
    role: "candidate",
    articles: [{ slug: "recognize-job-payment-scams", category: "safety" }],
  });
  assert.equal(fallback.action, null);
  assert.deepEqual(fallback.citedSlugs, []);
  assert.match(fallback.answer, /role and city/i);
});

test("job-search support preserves role and location instead of repeating a generic menu", () => {
  const first = extractAssistantJobSearch({ message: "Chef jobs in Delhi" });
  assert.deepEqual(first, { keyword: "Chef", location: "Delhi", nearby: false });
  const direct = guidedAssistantReply({ intent: "job_search", language: "en", role: "candidate", jobSearch: first });
  assert.match(direct.answer, /Chef jobs in Delhi/);
  assert.equal(direct.action, "jobs");
  assert.deepEqual(direct.suggestedReplies, []);
  assert.equal(assistantAction(direct.action, "candidate", first).href, "/jobs?keyword=Chef&location=Delhi");

  const nearby = extractAssistantJobSearch({ message: "Kitchen helper jobs near me" });
  const clarification = guidedAssistantReply({ intent: "job_search", language: "en", role: "candidate", jobSearch: nearby });
  assert.match(clarification.answer, /cannot detect your city automatically/i);
  assert.equal(clarification.action, null);

  const continued = extractAssistantJobSearch({
    message: "Delhi",
    history: [{ role: "user", text: "Kitchen helper jobs near me" }],
  });
  assert.deepEqual(continued, { keyword: "Kitchen helper", location: "Delhi", nearby: false });
});

test("support tickets belong to an authenticated candidate or recruiter and keep internal notes private", async () => {
  assert.deepEqual(SupportTicket.schema.path("accountType").options.enum, ["candidate", "recruiter"]);
  assert.ok(SupportTicket.schema.path("user").options.required);
  assert.ok(SupportTicket.schema.path("ticketNumber").options.unique);
  const controller = await readFile(new URL("../controllers/supportTicketController.js", import.meta.url), "utf8");
  assert.match(controller, /findOne\(\{ _id: ticketId, user: userId \}\)/);
  assert.match(controller, /filter\(\(message\) => !message\.internal\)/);
});

test("public help APIs expose only published articles and admin support uses module RBAC", async () => {
  assert.deepEqual(HelpArticle.schema.path("status").options.enum, ["draft", "published", "archived"]);
  const publicController = await readFile(new URL("../controllers/helpArticleController.js", import.meta.url), "utf8");
  const adminRoutes = await readFile(new URL("../routes/supportAdminRoutes.js", import.meta.url), "utf8");
  assert.match(publicController, /status: "published"/);
  assert.match(publicController, /normalizedSearchTerms/);
  assert.match(publicController, /articleSearchScore/);
  assert.match(publicController, /\{ content: pattern \}/);
  assert.match(adminRoutes, /requireAdminAccess\("support"\)/);
  assert.match(adminRoutes, /requireAdminEditor/);
});

test("support chatbot uses Cloudflare AI with a local guided fallback and approved actions", async () => {
  const [controller, provider, routes] = await Promise.all([
    readFile(new URL("../controllers/helpArticleController.js", import.meta.url), "utf8"),
    readFile(new URL("../utils/supportAiProvider.js", import.meta.url), "utf8"),
    readFile(new URL("../routes/helpArticleRoutes.js", import.meta.url), "utf8"),
  ]);
  assert.match(routes, /router\.post\("\/assistant", answerSupportAssistant\)/);
  assert.doesNotMatch(controller, /generateCandidateAiJson/);
  assert.doesNotMatch(controller, /candidateAiProvider/);
  assert.doesNotMatch(provider, /gemini/i);
  assert.match(controller, /generateCloudflareSupportReply/);
  assert.match(controller, /\|\| guidedResult/);
  assert.match(provider, /api\.cloudflare\.com/);
  assert.match(provider, /VERIFIED_REFERENCES/);
  assert.match(provider, /actual goal/);
  assert.match(provider, /numbered steps/);
  assert.match(provider, /clarification question/);
  assert.match(provider, /Hinglish/);
  assert.match(controller, /guidedAssistantReply/);
  assert.match(controller, /const assistantAction/);
  assert.match(controller, /allowedSlugs/);
  assert.match(controller, /socialAssistantReply/);
  assert.match(controller, /nice to meet you\|good to meet you\|you too/);
  assert.match(controller, /filter\(\(\{ score \}\) => score > 0\)/);
});

test("support endpoints are mounted with a dedicated distributed rate limit", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /keyPrefix: "rate-limit:support"/);
  assert.match(app, /requireDistributed: true/);
  assert.match(app, /app\.use\("\/api\/v1\/support", supportTicketRoutes\)/);
  assert.match(app, /app\.use\("\/api\/v1\/admin\/support", supportAdminRoutes\)/);
});

test("Supreme Admin can hide or show the public chatbot through persisted site settings", async () => {
  const [model, publicController, adminController, adminRoutes] = await Promise.all([
    readFile(new URL("../models/SiteSettings.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/siteSettingsController.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/adminController.js", import.meta.url), "utf8"),
    readFile(new URL("../routes/adminRoutes.js", import.meta.url), "utf8"),
  ]);
  assert.match(model, /chatbotEnabled:\s*\{ type: Boolean, default: true \}/);
  assert.match(publicController, /chatbotEnabled: settings\?\.features\?\.chatbotEnabled !== false/);
  assert.match(adminController, /export const updateAdminChatbotVisibility/);
  assert.match(adminController, /site_chatbot_enabled/);
  assert.match(adminController, /site_chatbot_disabled/);
  assert.match(adminRoutes, /router\.use\("\/settings", requireSupremeAdmin\)/);
  assert.match(adminRoutes, /router\.patch\("\/settings\/chatbot", updateAdminChatbotVisibility\)/);
});

test("ticket attachments are validated, private and exposed through short-lived authorized links", async () => {
  const messageSchema = SupportTicket.schema.path("messages").schema;
  const attachmentSchema = messageSchema.path("attachments").schema;
  assert.equal(attachmentSchema.path("key").options.select, false);
  assert.equal(attachmentSchema.path("size").options.max, 5 * 1024 * 1024);

  const [uploadMiddleware, customerRoutes, adminRoutes, attachmentUtility] = await Promise.all([
    readFile(new URL("../middlewares/uploadMiddleware.js", import.meta.url), "utf8"),
    readFile(new URL("../routes/supportTicketRoutes.js", import.meta.url), "utf8"),
    readFile(new URL("../routes/supportAdminRoutes.js", import.meta.url), "utf8"),
    readFile(new URL("../utils/supportAttachments.js", import.meta.url), "utf8"),
  ]);
  assert.match(uploadMiddleware, /scanBufferWithClamAv\(file\.buffer\)/);
  assert.match(uploadMiddleware, /\.array\("attachments", 3\)/);
  assert.match(customerRoutes, /uploadSupportAttachmentFiles, replyToMySupportTicket/);
  assert.match(adminRoutes, /uploadSupportAttachmentFiles, addAdminSupportMessage/);
  assert.match(attachmentUtility, /getR2SignedUrl\(attachment\.key, 60 \* 10/);
  assert.doesNotMatch(attachmentUtility, /isPublic:\s*true/);
});

test("support replies create customer notifications, emails and ticket-specific unread state", async () => {
  assert.ok(Notification.schema.path("type").enumValues.includes("support_ticket"));
  assert.ok(Notification.schema.path("entityType").enumValues.includes("support_ticket"));

  const [customerController, adminController, notificationController, notifier] = await Promise.all([
    readFile(new URL("../controllers/supportTicketController.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/supportAdminController.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/notificationController.js", import.meta.url), "utf8"),
    readFile(new URL("../utils/supportNotifications.js", import.meta.url), "utf8"),
  ]);

  assert.match(adminController, /notifySupportCustomer/);
  assert.match(notifier, /createNotification/);
  assert.match(notifier, /await sendEmail/);
  assert.match(notifier, /@privacy\.invalid/);
  assert.match(adminController, /SUPPORT_RECIPIENT_UNAVAILABLE/);
  assert.match(adminController, /support_reply_failed/);
  assert.match(notifier, /dedupe:\s*true/);
  assert.match(customerController, /type:\s*"support_ticket"[\s\S]*isRead:\s*false/);
  assert.match(notificationController, /filter\.type = req\.query\.type/);
});

test("support operations include SLAs, deterministic priority, team alerts, assignment and customer feedback", async () => {
  const [adminController, customerController, adminRoutes, customerRoutes, sla, teamNotifier, feedbackModel] = await Promise.all([
    readFile(new URL("../controllers/supportAdminController.js", import.meta.url), "utf8"),
    readFile(new URL("../controllers/supportTicketController.js", import.meta.url), "utf8"),
    readFile(new URL("../routes/supportAdminRoutes.js", import.meta.url), "utf8"),
    readFile(new URL("../routes/supportTicketRoutes.js", import.meta.url), "utf8"),
    readFile(new URL("../utils/supportSla.js", import.meta.url), "utf8"),
    readFile(new URL("../utils/supportTeamNotifications.js", import.meta.url), "utf8"),
    readFile(new URL("../models/HelpArticleFeedback.js", import.meta.url), "utf8"),
  ]);
  assert.ok(SupportTicket.schema.path("responseDueAt"));
  assert.ok(SupportTicket.schema.path("resolutionDueAt"));
  assert.ok(SupportTicket.schema.path("satisfaction.rating"));
  assert.match(sla, /urgent:[\s\S]*response: 1[\s\S]*resolution: 8/);
  assert.match(adminController, /supportPriorityRankExpression/);
  assert.match(adminController, /supportAgentId/);
  assert.match(adminController, /recordAdminAuditEvent/);
  assert.match(adminRoutes, /router\.get\("\/agents", getAdminSupportAgents\)/);
  assert.match(customerController, /notifySupportTeam/);
  assert.match(teamNotifier, /modules: "support"/);
  assert.match(customerRoutes, /router\.post\("\/tickets\/:ticketId\/rating", rateMySupportTicket\)/);
  assert.match(feedbackModel, /article: 1, fingerprint: 1.*unique: true/);
});
