import assert from "node:assert/strict";
import test from "node:test";

import { buildFunnelStages, funnelRate } from "../utils/activationFunnel.js";

test("activation funnel reports stable rates without division errors", () => {
  assert.equal(funnelRate(25, 100), 25);
  assert.equal(funnelRate(1, 3), 33.3);
  assert.equal(funnelRate(4, 0), 0);
});

test("activation funnel compares each stage with start and previous stage", () => {
  const stages = buildFunnelStages([
    { key: "registered", label: "Registered", count: 100 },
    { key: "ready", label: "Ready", count: 60 },
    { key: "applied", label: "Applied", count: 30 },
  ]);

  assert.deepEqual(stages.map(({ count, fromStartPercent, fromPreviousPercent }) => ({ count, fromStartPercent, fromPreviousPercent })), [
    { count: 100, fromStartPercent: 100, fromPreviousPercent: 100 },
    { count: 60, fromStartPercent: 60, fromPreviousPercent: 60 },
    { count: 30, fromStartPercent: 30, fromPreviousPercent: 50 },
  ]);
});

