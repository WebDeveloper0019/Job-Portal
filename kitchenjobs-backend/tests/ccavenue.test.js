import assert from "node:assert/strict";
import test from "node:test";
import {
  decryptCcavenueResponse,
  encryptCcavenueRequest,
  getCcavenueConfig,
} from "../utils/ccavenue.js";

test("CCAvenue request encryption round-trips transaction fields", () => {
  const workingKey = "test-working-key-123";
  const payload = {
    merchant_id: "12345",
    order_id: "KJRABC123456789",
    currency: "INR",
    amount: "999.00",
  };

  const encrypted = encryptCcavenueRequest(payload, workingKey);
  const decrypted = decryptCcavenueResponse(encrypted, workingKey);

  assert.match(encrypted, /^[a-f\d]+$/);
  assert.deepEqual(decrypted, payload);
});

test("CCAvenue decryption rejects malformed gateway data", () => {
  assert.throws(
    () => decryptCcavenueResponse("not-hex", "test-working-key-123"),
    /could not be verified/i
  );
});

test("CCAvenue test configuration only permits the test gateway host", () => {
  const names = [
    "CCAVENUE_MODE",
    "CCAVENUE_MERCHANT_ID",
    "CCAVENUE_ACCESS_CODE",
    "CCAVENUE_WORKING_KEY",
    "CCAVENUE_PAYMENT_URL",
  ];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));

  Object.assign(process.env, {
    CCAVENUE_MODE: "test",
    CCAVENUE_MERCHANT_ID: "123",
    CCAVENUE_ACCESS_CODE: "access-code",
    CCAVENUE_WORKING_KEY: "working-key",
    CCAVENUE_PAYMENT_URL: "https://attacker.example/checkout",
  });

  try {
    assert.throws(() => getCcavenueConfig(), /invalid configuration/i);
  } finally {
    names.forEach((name) => {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    });
  }
});
