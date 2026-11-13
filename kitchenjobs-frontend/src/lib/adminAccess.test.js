import test from "node:test";
import assert from "node:assert/strict";
import {
  adminCanAccessPath,
  getAdminAccess,
  getAdminHomePath,
  getAdminModuleForPath,
} from "./adminAccess.js";

test("Supreme Admin has unrestricted frontend access", () => {
  const admin = { access: { isOwner: true, accessLevel: "supreme_admin", modules: [] } };
  assert.equal(getAdminAccess(admin).unrestricted, true);
  assert.equal(getAdminHomePath(admin), "/kj-ops-console/reports/revenue");
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/settings"), true);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/settings/tax"), true);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/users/admin-users"), true);
});

test("jobs-only Assigned Admin cannot manually open other module URLs", () => {
  const admin = { access: { isOwner: false, accessLevel: "assigned_admin", modules: ["jobs"] } };
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/jobs/all"), true);
  for (const denied of [
    "/kj-ops-console/users/candidates",
    "/kj-ops-console/users/recruiters",
    "/kj-ops-console/applications",
    "/kj-ops-console/plans-payments/plans",
    "/kj-ops-console/reports/users",
    "/kj-ops-console/settings",
    "/kj-ops-console/settings/tax",
    "/kj-ops-console/users/admin-users",
  ]) assert.equal(adminCanAccessPath(admin, denied), false, `${denied} must be denied`);
});

test("Assigned Admin with three modules receives exactly those sections", () => {
  const admin = { access: { isOwner: false, accessLevel: "assigned_admin", modules: ["jobs", "applications", "recruiters"] } };
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/jobs/pending"), true);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/applications"), true);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/users/recruiters"), true);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/users/candidates"), false);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/settings"), false);
});

test("stale Assigned Admin data cannot expose Supreme Admin-only pages", () => {
  const admin = {
    access: {
      isOwner: false,
      accessLevel: "supreme_admin",
      modules: ["settings", "admin_management", "audit_logs", "jobs"],
    },
  };
  assert.equal(getAdminAccess(admin).unrestricted, false);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/jobs/all"), true);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/settings"), false);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/users/admin-users"), false);
  assert.equal(adminCanAccessPath(admin, "/kj-ops-console/activity-logs"), false);
});

test("route mapping separates sensitive and user-management modules", () => {
  assert.equal(getAdminModuleForPath("/kj-ops-console/dashboard"), "dashboard");
  assert.equal(getAdminModuleForPath("/kj-ops-console/users/admin-users"), "admin_management");
  assert.equal(getAdminModuleForPath("/kj-ops-console/settings/master-data"), "master_data");
  assert.equal(getAdminModuleForPath("/kj-ops-console/activity-logs"), "audit_logs");
});
