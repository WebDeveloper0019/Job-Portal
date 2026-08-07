import test from "node:test";
import assert from "node:assert/strict";
import {
  getDashboardPath,
  getPostLoginPath,
  getProfileLinks,
  getRoleHomePath,
  getSafeCallbackUrl,
} from "./authNavigation.js";

test("dashboard paths are role aware", () => {
  assert.equal(getDashboardPath("candidate"), "/candidate/dashboard");
  assert.equal(getDashboardPath("recruiter"), "/recruiter/dashboard");
});

test("incomplete recruiters continue onboarding after login", () => {
  assert.equal(
    getRoleHomePath({ role: "recruiter", onboarding: { completed: false } }),
    "/recruiter/onboarding"
  );
  assert.equal(
    getRoleHomePath({ role: "recruiter", onboarding: { completed: true } }),
    "/recruiter/dashboard"
  );
  assert.equal(
    getPostLoginPath({
      role: "recruiter",
      user: { role: "recruiter", onboarding: { completed: false } },
    }),
    "/recruiter/onboarding"
  );
});

test("callback URLs allow only same-origin relative paths", () => {
  assert.equal(
    getSafeCallbackUrl("/jobs/commis-chef-1", "apply"),
    "/jobs/commis-chef-1"
  );
  assert.equal(
    getSafeCallbackUrl("/internships/kitchen-intern-1", "save"),
    "/internships/kitchen-intern-1"
  );
  assert.equal(
    getSafeCallbackUrl("/jobs/commis-chef-1?from=apply", "apply"),
    "/jobs/commis-chef-1?from=apply"
  );
  assert.equal(getSafeCallbackUrl("https://evil.example/phish", "apply"), "");
  assert.equal(getSafeCallbackUrl("//evil.example/phish", "apply"), "");
  assert.equal(getSafeCallbackUrl("/blog", "apply"), "");
  assert.equal(getSafeCallbackUrl("/jobs/commis-chef-1", ""), "");
});

test("normal login goes to dashboard and intent login returns to callback", () => {
  assert.equal(
    getPostLoginPath({ callbackUrl: "", intent: "", role: "candidate" }),
    "/candidate/dashboard"
  );
  assert.equal(
    getPostLoginPath({
      callbackUrl: "/jobs/commis-chef-1",
      intent: "apply",
      role: "candidate",
    }),
    "/jobs/commis-chef-1"
  );
  assert.equal(
    getPostLoginPath({
      callbackUrl: "/companies",
      intent: "apply",
      role: "candidate",
    }),
    "/candidate/dashboard"
  );
});

test("profile menus contain required role-specific destinations", () => {
  assert.deepEqual(
    getProfileLinks("candidate").map((item) => item.name),
    [
      "Dashboard",
      "My Profile",
      "Applications",
      "Hiring Inbox",
      "Saved Jobs",
      "Resume",
      "Plans",
      "Career Tools",
      "Settings",
    ]
  );
  assert.deepEqual(
    getProfileLinks("recruiter").map((item) => item.name),
    [
      "Dashboard",
      "Company Profile",
      "Posted Jobs",
      "Applicants",
      "Subscription",
      "Settings",
    ]
  );
});
