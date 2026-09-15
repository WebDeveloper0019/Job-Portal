import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  isMongoTransactionUnsupported,
  runMongoTransaction,
} from "../utils/mongoTransaction.js";
import {
  buildOfferCampaignId,
  offerRequiresReservation,
} from "../utils/offerReservations.js";

const source = (relativePath) =>
  readFile(new URL(relativePath, import.meta.url), "utf8");

test("Mongo transaction helper commits supported work and always closes its session", async () => {
  const calls = [];
  const session = {
    async withTransaction(work, options) {
      calls.push(["transaction", options.writeConcern.w]);
      await work();
    },
    async endSession() {
      calls.push(["end"]);
    },
  };
  const value = await runMongoTransaction(
    async (activeSession) => {
      assert.equal(activeSession, session);
      calls.push(["work"]);
      return "committed";
    },
    { startSession: async () => session }
  );
  assert.equal(value, "committed");
  assert.deepEqual(calls, [
    ["transaction", "majority"],
    ["work"],
    ["end"],
  ]);
});

test("Mongo transaction helper uses only the explicit compensation-safe fallback on standalone Mongo", async () => {
  const session = {
    async withTransaction() {
      throw new Error(
        "Transaction numbers are only allowed on a replica set member or mongos"
      );
    },
    async endSession() {},
  };
  let fallbackCalls = 0;
  const result = await runMongoTransaction(
    async () => "not-run",
    {
      startSession: async () => session,
      fallbackWork: async () => {
        fallbackCalls += 1;
        return "fallback";
      },
    }
  );
  assert.equal(result, "fallback");
  assert.equal(fallbackCalls, 1);
  assert.equal(
    isMongoTransactionUnsupported(
      new Error("Transactions are not supported by this deployment")
    ),
    true
  );

  await assert.rejects(
    runMongoTransaction(async () => {}, {
      startSession: async () => ({
        withTransaction: async () => {
          throw new Error("validation failed");
        },
        endSession: async () => {},
      }),
      fallbackWork: async () => "must-not-run",
    }),
    /validation failed/
  );
});

test("payment activation captures restoration state before granting either candidate or recruiter entitlements", async () => {
  const [candidate, recruiter] = await Promise.all([
    source("../controllers/candidateBillingController.js"),
    source("../controllers/recruiterBillingController.js"),
  ]);
  const candidateActivation = candidate.slice(
    candidate.indexOf("const activateCandidatePayment"),
    candidate.indexOf("export const getCandidateInvoice")
  );
  const recruiterActivation = recruiter.slice(
    recruiter.indexOf("const activateRecruiterPayment"),
    recruiter.indexOf("export const createRecruiterCheckoutSession")
  );
  assert.ok(
    candidateActivation.indexOf('"metadata.purchase.previousPlan"') <
      candidateActivation.indexOf("const planUpdate = await Candidate.updateOne")
  );
  assert.ok(
    recruiterActivation.indexOf('"metadata.purchase.previousPlan"') <
      recruiterActivation.indexOf("const planUpdate = await Recruiter.updateOne")
  );
  assert.match(candidateActivation, /runMongoTransaction/);
  assert.match(recruiterActivation, /runMongoTransaction/);
  assert.match(candidateActivation, /offerReservationRequired/);
  assert.match(recruiterActivation, /offerReservationRequired/);
});

test("limited offers reserve redemption capacity atomically before gateway checkout", async () => {
  const [reservations, candidate, recruiter] = await Promise.all([
    source("../utils/offerReservations.js"),
    source("../controllers/candidateBillingController.js"),
    source("../controllers/recruiterBillingController.js"),
  ]);
  assert.equal(buildOfferCampaignId("candidate", "Launch.2026"), "candidate:launch2026");
  assert.equal(offerRequiresReservation({ conditions: {} }), false);
  assert.equal(
    offerRequiresReservation({ conditions: { maxRedemptions: 10 } }),
    true
  );
  assert.equal(
    offerRequiresReservation({ conditions: { audience: "new_customers" } }),
    true
  );
  assert.match(reservations, /activeCount: \{ \$lt: maxRedemptions \}/);
  assert.match(reservations, /\[userPath\]: \{ \$lt: perUserLimit \}/);
  assert.match(reservations, /\$inc: \{/);
  assert.match(reservations, /\$push: \{ reservations: reservation \}/);
  assert.ok(
    candidate.indexOf("reserveOfferRedemption") <
      candidate.indexOf("await CandidateTransaction.create")
  );
  assert.ok(
    recruiter.lastIndexOf("reserveOfferRedemption") <
      recruiter.indexOf("await RecruiterTransaction.findOneAndUpdate", recruiter.indexOf("export const createRecruiterCheckoutSession"))
  );
});

test("scheduled reconciliation validates currency and catalog saves share one audited transaction", async () => {
  const [operations, admin] = await Promise.all([
    source("../utils/paymentReconciliation.js"),
    source("../controllers/adminController.js"),
  ]);
  assert.match(operations, /order_currncy \|\| gateway\?\.order_currency/);
  assert.match(operations, /RecruiterTransaction/);
  assert.match(operations, /status: "processing"/);
  const catalogUpdate = admin.slice(
    admin.indexOf("export const updateAdminPlanCatalog"),
    admin.indexOf("export const getAdminSubscriptions")
  );
  assert.match(catalogUpdate, /runMongoTransaction/);
  assert.match(catalogUpdate, /saveRecruiterBillingCatalog[\s\S]*\{ session \}/);
  assert.match(catalogUpdate, /saveCandidateBillingCatalog[\s\S]*\{ session \}/);
  assert.match(catalogUpdate, /AdminAuditLog\.create/);
});

test("admin audits use a durable outbox and one-time cancellation wording is truthful", async () => {
  const [admin, audit, candidate, recruiter, policy, policyMessages] = await Promise.all([
    source("../controllers/adminController.js"),
    source("../utils/adminAudit.js"),
    source("../controllers/candidateBillingController.js"),
    source("../controllers/recruiterBillingController.js"),
    source("../../kitchenjobs-frontend/src/app/cancellation-refund-policy/page.jsx"),
    source("../../kitchenjobs-frontend/src/messages/en/publicPages.json"),
  ]);
  assert.match(admin, /recordAdminAuditEvent/);
  assert.match(audit, /AdminAuditOutbox\.create/);
  assert.match(audit, /Failure of both writes is intentionally fail/);
  assert.match(candidate, /one-time plan and does not auto-renew/);
  assert.match(recruiter, /one-time plan and does not auto-renew/);
  assert.match(policy, /cancellation_refund_policy_938a763bf5/);
  assert.match(policyMessages, /candidate and recruiter plans/i);
  assert.match(policyMessages, /do not renew automatically/i);
});

test("deterministic recruiter matching is billed and described honestly", async () => {
  const [controller, catalog, applicationPage] = await Promise.all([
    source("../controllers/recruiterController.js"),
    source("../utils/billingCatalogAdmin.js"),
    source("../../kitchenjobs-frontend/src/app/recruiter/applications/[applicationId]/page.jsx"),
  ]);
  assert.match(controller, /scoringMethod: "deterministic_rules_v1"/);
  assert.match(controller, /Rules-based candidate ranking/);
  assert.match(catalog, /Automated Matching Add-on/);
  assert.match(applicationPage, /deterministic candidate scoring/);
});

test("recruiter billing mutations require company billing permission", async () => {
  const recruiterBilling = await source("../controllers/recruiterBillingController.js");
  assert.match(recruiterBilling, /membershipCan\(membership, permission\)/);
  assert.match(
    recruiterBilling,
    /createRecruiterCheckoutSession[\s\S]*requireBillingPermission\(recruiter, req\.user\._id, "billing:manage"\)/
  );
  assert.match(
    recruiterBilling,
    /requestRecruiterTransactionRefund[\s\S]*requireBillingPermission\(recruiter, req\.user\._id, "billing:manage"\)/
  );
  assert.match(
    recruiterBilling,
    /getRecruiterBillingInvoice[\s\S]*requireBillingPermission\(recruiter, req\.user\._id, "billing:view"\)/
  );
});
