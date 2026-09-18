import test from "node:test";
import assert from "node:assert/strict";
import { formatAdminModuleName, normalizeAdminRoles } from "./adminRoles.js";

test("normalizes the backend roles response that uses modules", () => {
  const result = normalizeAdminRoles({
    note: "Backend policy",
    roles: [
      {
        key: "supreme_admin",
        name: "Supreme Admin",
        modules: ["dashboard", "admin_management"],
      },
    ],
  });

  assert.equal(result.note, "Backend policy");
  assert.deepEqual(result.roles[0].modules, ["dashboard", "admin_management"]);
});

test("roles page normalization never exposes a missing iterable", () => {
  const result = normalizeAdminRoles({ roles: [{ key: "assigned_admin" }] });
  assert.deepEqual(result.roles[0].modules, []);
  assert.deepEqual(normalizeAdminRoles(null).roles, []);
});

test("supports the previous permissions field during rolling deployments", () => {
  const result = normalizeAdminRoles({
    roles: [{ key: "assigned_admin", permissions: ["jobs"] }],
  });
  assert.deepEqual(result.roles[0].modules, ["jobs"]);
  assert.equal(formatAdminModuleName("admin_management"), "Admin Management");
});
