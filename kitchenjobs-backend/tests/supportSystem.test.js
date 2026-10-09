import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import HelpArticle from "../models/HelpArticle.js";
import SupportTicket from "../models/SupportTicket.js";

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
  assert.match(adminRoutes, /requireAdminAccess\("support"\)/);
  assert.match(adminRoutes, /requireAdminEditor/);
});

test("support endpoints are mounted with a dedicated distributed rate limit", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /keyPrefix: "rate-limit:support"/);
  assert.match(app, /requireDistributed: true/);
  assert.match(app, /app\.use\("\/api\/v1\/support", supportTicketRoutes\)/);
  assert.match(app, /app\.use\("\/api\/v1\/admin\/support", supportAdminRoutes\)/);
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
