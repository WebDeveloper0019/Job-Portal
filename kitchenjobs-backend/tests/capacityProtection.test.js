import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFile } from "node:fs/promises";
import { createOverloadProtection } from "../middlewares/overloadProtection.js";

const response = () => {
  const res = new EventEmitter();
  res.headers = {};
  res.setHeader = (name, value) => {
    res.headers[name] = value;
  };
  res.status = (statusCode) => {
    res.statusCode = statusCode;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  return res;
};

test("overload protection rejects excess work and releases capacity once", () => {
  const middleware = createOverloadProtection({
    maxConcurrentRequests: 1,
    exempt: () => false,
  });
  const first = response();
  let firstContinued = false;
  middleware({ path: "/api/v1/jobs", requestId: "request-1" }, first, () => {
    firstContinued = true;
  });
  assert.equal(firstContinued, true);
  assert.equal(middleware.getStats().activeRequests, 1);

  const second = response();
  middleware({ path: "/api/v1/jobs", requestId: "request-2" }, second, () => {});
  assert.equal(second.statusCode, 503);
  assert.equal(second.headers["Retry-After"], "1");
  assert.equal(second.body.code, "SERVER_BUSY");

  first.emit("finish");
  first.emit("close");
  assert.equal(middleware.getStats().activeRequests, 0);
  assert.equal(middleware.getStats().rejectedRequests, 1);
});

test("critical health and provider callback paths remain available under load", () => {
  const middleware = createOverloadProtection({ maxConcurrentRequests: 1 });
  const busy = response();
  middleware({ path: "/api/v1/jobs" }, busy, () => {});

  for (const path of [
    "/health/ready",
    "/api/v1/candidate/billing/ccavenue/return",
    "/api/v1/recruiter/billing/ccavenue/return",
    "/api/v1/webhooks/msg91/whatsapp",
  ]) {
    let continued = false;
    middleware({ path }, response(), () => {
      continued = true;
    });
    assert.equal(continued, true, `${path} should bypass overload shedding`);
  }
});

test("production server binds privately and configures bounded HTTP lifetimes", async () => {
  const source = await readFile(new URL("../server.js", import.meta.url), "utf8");
  assert.match(source, /API_BIND_HOST/);
  assert.match(source, /"127\.0\.0\.1"/);
  assert.match(source, /httpServer\.requestTimeout/);
  assert.match(source, /httpServer\.headersTimeout/);
  assert.match(source, /httpServer\.keepAliveTimeout/);
  assert.match(source, /httpServer\.maxRequestsPerSocket/);
  assert.match(source, /SHUTDOWN_TIMEOUT_MS/);
  assert.match(source, /httpServer\.closeIdleConnections/);
  assert.match(source, /shutdownStarted/);
});
