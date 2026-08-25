import test from "node:test";
import assert from "node:assert/strict";
import {
  isLaunchPromotionCoupon,
  launchPromotionConditions,
  normalizeCouponCode,
} from "../utils/launchPromotion.js";

test("launch coupon comparison is case-insensitive and safely normalized", () => {
  assert.equal(normalizeCouponCode("  kjpremium100  "), "KJPREMIUM100");
  assert.equal(isLaunchPromotionCoupon("kjpremium100"), true);
  assert.equal(isLaunchPromotionCoupon("KJ PREMIUM 100"), true);
  assert.equal(isLaunchPromotionCoupon("NOT-THE-COUPON"), false);
});

test("launch coupon is limited globally and once per candidate", () => {
  assert.equal(launchPromotionConditions.maxRedemptions, 100);
  assert.equal(launchPromotionConditions.perUserLimit, 1);
  assert.equal(launchPromotionConditions.audience, "new_customers");
});
