import assert from "node:assert/strict";
import test from "node:test";
import { resolveCandidateDisplayRole } from "./candidateDisplayRole.js";

test("candidate header uses the saved role instead of a generic placeholder", () => {
  assert.equal(
    resolveCandidateDisplayRole(
      { headline: "Job seeker", preferredRole: "Sous Chef" },
      { headline: "Commis Chef" }
    ),
    "Commis Chef"
  );
  assert.equal(resolveCandidateDisplayRole({ headline: "Sous Chef" }), "Sous Chef");
});

test("candidate header returns no invented role when the profile has none", () => {
  assert.equal(resolveCandidateDisplayRole({ role: "candidate" }), "");
  assert.equal(resolveCandidateDisplayRole({ profileTitle: "Job seeker" }), "");
});

test("candidate header tolerates absent user and profile data", () => {
  assert.equal(resolveCandidateDisplayRole(null, null), "");
  assert.equal(resolveCandidateDisplayRole(null, { headline: "Pastry Chef" }), "Pastry Chef");
  assert.equal(resolveCandidateDisplayRole({ headline: "Sous Chef" }, null), "Sous Chef");
});
