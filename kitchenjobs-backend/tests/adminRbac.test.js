import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assignmentHasModule } from "../middlewares/adminAccess.middleware.js";
import {
  ADMIN_ASSIGNMENT_MODULES,
  ASSIGNED_ADMIN_MODULES,
  SUPREME_ONLY_ADMIN_MODULES,
  assignmentBelongsToAdmin,
} from "../models/AdminAssignment.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("assigned admins receive only explicit modules", () => {
  const jobsOnly = { isOwner: false, accessLevel: "assigned_admin", modules: ["jobs"] };
  assert.equal(assignmentHasModule(jobsOnly, "jobs"), true);
  for (const denied of ["candidates", "applications", "recruiters", "billing", "reports", "settings", "admin_management", "audit_logs"]) {
    assert.equal(assignmentHasModule(jobsOnly, denied), false, `${denied} must be denied`);
  }
  assert.ok(ADMIN_ASSIGNMENT_MODULES.includes("admin_management"));
  assert.deepEqual(SUPREME_ONLY_ADMIN_MODULES, ["admin_management", "settings", "audit_logs"]);
  assert.equal(ASSIGNED_ADMIN_MODULES.includes("settings"), false);
  assert.equal(ASSIGNED_ADMIN_MODULES.includes("audit_logs"), false);
  assert.equal(
    assignmentHasModule(
      { isOwner: false, accessLevel: "assigned_admin", modules: ["audit_logs"] },
      "audit_logs"
    ),
    false
  );
});

test("assigned admins can be limited to view-only access", async () => {
  const model = await read("../models/AdminAssignment.js");
  const middleware = await read("../middlewares/adminAccess.middleware.js");
  const routes = await read("../routes/adminRoutes.js");
  const masterDataRoutes = await read("../routes/masterDataRoutes.js");
  const controller = await read("../controllers/adminController.js");
  assert.match(model, /enum: \["viewer", "editor"\]/);
  assert.match(middleware, /requireAdminEditor/);
  assert.match(middleware, /view-only\. Editor access is required/);
  assert.match(routes, /router\.use\(requireAdminEditor\)/);
  assert.match(masterDataRoutes, /requireAdminAccess\("master_data"\), requireAdminEditor/);
  assert.match(controller, /permissionLevel === "editor" && canDeleteUsers/);
});

test("legacy administrative flag no longer grants unrestricted backend access", async () => {
  const middleware = await read("../middlewares/adminAccess.middleware.js");
  assert.doesNotMatch(middleware, /accessLevel\s*===\s*["']administrative["']/);
  assert.match(middleware, /if \(assignment\.isOwner\)/);
  assert.equal(assignmentHasModule({ isOwner: false, accessLevel: "administrative", modules: ADMIN_ASSIGNMENT_MODULES }, "jobs"), false);
  assert.match(middleware, /requireSupremeAdmin/);
});

test("admin management, settings, activity logs and assignment APIs require Supreme Admin", async () => {
  const routes = await read("../routes/adminRoutes.js");
  assert.match(routes, /router\.use\("\/activity-logs", requireSupremeAdmin\)/);
  assert.match(routes, /router\.use\("\/settings", requireSupremeAdmin\)/);
  assert.match(routes, /router\.use\("\/assignments", requireSupremeAdmin\)/);
  assert.match(routes, /router\.use\("\/users\/admins", requireSupremeAdmin\)/);
  assert.match(routes, /requireAdminAccess\("candidates"\), getAdminCandidates/);
  assert.match(routes, /requireAnyAdminAccess\("recruiters", "verification"\)/);
});

test("Supreme Admin securely controls Assigned Admin credentials and sessions", async () => {
  const routes = await read("../routes/adminRoutes.js");
  const controller = await read("../controllers/adminController.js");
  assert.match(routes, /\/users\/admins\/:userId\/credentials/);
  assert.match(routes, /\/users\/admins\/:userId\/status/);
  assert.match(routes, /\/users\/admins\/:userId\/revoke-sessions/);
  assert.match(routes, /\/users\/admins\/:userId\/force-password-reset/);
  assert.match(routes, /\/users\/admins\/:userId\/reset-mfa/);
  assert.match(routes, /rate-limit:admin-credential-control/);
  assert.match(routes, /requireDistributed: true/);
  assert.match(controller, /confirmSupremeAdminPassword/);
  assert.match(controller, /The protected Supreme Admin account cannot be controlled/);
  assert.match(controller, /RefreshSession\.deleteMany\(\{ user: user\._id \}\)/);
  assert.match(controller, /admin_password_reset_forced/);
  assert.match(controller, /adminTwoFactorMethods = \["sms"\]/);
  assert.match(controller, /AdminPasskey\.deleteMany\(\{ user: user\._id \}\)/);
});

test("privilege escalation payloads and second Supreme Admin are rejected", async () => {
  const controller = await read("../controllers/adminController.js");
  assert.match(controller, /\["supreme_admin", "administrative"\]\.includes\(requestedAccessLevel\)/);
  assert.match(controller, /A Supreme Admin already exists/);
  assert.match(controller, /Only the Supreme Admin can manage admin assignments/);
  assert.match(controller, /targetIsOwner[\s\S]{0,120}Supreme Admin cannot be changed/);
});

test("ordinary users use a 10-day recovery queue while admin deletion is immediate", async () => {
  const controller = await read("../controllers/adminController.js");
  const accountDeletion = await read("../utils/accountDeletion.js");
  assert.match(controller, /graceDays: 10/);
  assert.match(controller, /status: "pending_deletion"/);
  assert.match(controller, /cancelScheduledAccountDeletion/);
  assert.match(controller, /User\.deleteOne\(\{ _id: adminUser\._id, role: "admin" \}\)/);
  assert.match(controller, /The Supreme Admin cannot be deleted/);
  assert.match(accountDeletion, /safeGraceDays \* DAY_MS/);
});

test("database and migration preserve exactly one explicit Supreme Admin", async () => {
  const model = await read("../models/AdminAssignment.js");
  const migration = await read("../utils/migrateAdminRbac.js");
  assert.match(model, /partialFilterExpression: \{ isOwner: true \}/);
  assert.match(migration, /SUPREME_ADMIN_EMAIL/);
  assert.match(migration, /CONFIRM_SUPREME_ADMIN_EMAIL/);
  assert.match(migration, /withTransaction/);
  assert.match(migration, /accessLevel: "supreme_admin"/);
  assert.match(migration, /accessLevel = "assigned_admin"/);
});

test("an existing owner assignment never identifies another admin as Supreme Admin", async () => {
  const ownerAssignment = { adminUser: "owner-user-id", isOwner: true };
  assert.equal(
    assignmentBelongsToAdmin(ownerAssignment, { _id: "owner-user-id" }),
    true
  );
  assert.equal(
    assignmentBelongsToAdmin(ownerAssignment, { _id: "assigned-user-id" }),
    false
  );

  const middleware = await read("../middlewares/adminAccess.middleware.js");
  const controller = await read("../controllers/adminController.js");
  assert.match(
    middleware,
    /assignmentBelongsToAdmin\(existingOwner, adminUser\)/
  );
  assert.match(
    controller,
    /assignmentBelongsToAdmin\(existingOwner, adminUser\)/
  );
});
