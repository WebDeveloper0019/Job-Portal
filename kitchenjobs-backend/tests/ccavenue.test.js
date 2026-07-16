import assert from "node:assert/strict";
import test from "node:test";
import {
  decryptCcavenueResponse,
  encryptCcavenueRequest,
  getCcavenueConfig,
  validateCcavenueCheckoutPayload,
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

test("CCAvenue AES-128 output matches the NodeJS integration-kit byte format", () => {
  const encrypted = encryptCcavenueRequest(
    {
      tid: "1720960000000",
      merchant_id: "12345",
      redirect_url: "http://localhost:5000/a b",
      billing_name: "Test Recruiter",
    },
    "12345678901234567890123456789012"
  );

  assert.equal(
    encrypted,
    "2f4cdf9f9f9a6ce596bac9f6a826d3a9b39e2973864884b2131fb261437ced4339e0eeccda33e8633e43c47f6b322284f2f81b903665d221689e8219d53d4098dcccf976d8309d78159a6e44f56b227b9a8aad6690f5fca0cab07e5aa97924f20d4de7cf8d80bebaf2bced94fab987e0a6ef64b54dee3fc36b42b1e3e92b241d"
  );
});

test("CCAvenue AES-256 integration-kit encryption round-trips transaction fields", () => {
  const workingKey = "12345678901234567890123456789012";
  const payload = {
    tid: "1720960000000",
    merchant_id: "12345",
    order_id: "KJRABC123456789",
    currency: "INR",
    amount: "999.00",
    redirect_url: "http://localhost:5000/api/v1/recruiter/billing/ccavenue/return",
    billing_name: "Test Recruiter",
  };

  const encrypted = encryptCcavenueRequest(payload, workingKey, "aes256");
  const decrypted = decryptCcavenueResponse(encrypted, workingKey, "aes256");

  assert.match(encrypted, /^[a-f\d]+$/);
  assert.deepEqual(decrypted, payload);
});

test("CCAvenue decryption rejects malformed gateway data", () => {
  assert.throws(
    () => decryptCcavenueResponse("not-hex", "test-working-key-123"),
    /could not be verified/i
  );
});

test("CCAvenue checkout validation enforces gateway identifiers and URL limits", () => {
  const valid = {
    tid: "17209600000001234",
    merchant_id: "12345",
    order_id: "KJR1720960000000ABCDEF",
    currency: "INR",
    amount: "2999.00",
    redirect_url: "http://localhost:5000/api/v1/recruiter/billing/ccavenue/return",
    cancel_url: "http://localhost:5000/api/v1/recruiter/billing/ccavenue/return",
    language: "EN",
  };

  assert.equal(validateCcavenueCheckoutPayload(valid), valid);
  assert.throws(
    () => validateCcavenueCheckoutPayload({ ...valid, tid: "KJR123" }),
    /transaction identifier/i
  );
  assert.throws(
    () => validateCcavenueCheckoutPayload({ ...valid, merchant_id: "merchant" }),
    /merchant identifier/i
  );
  assert.throws(
    () => validateCcavenueCheckoutPayload({ ...valid, amount: "0.00" }),
    /amount/i
  );
});

test("CCAvenue test configuration only permits the test gateway host", () => {
  const names = [
    "CCAVENUE_MODE",
    "CCAVENUE_MERCHANT_ID",
    "CCAVENUE_ACCESS_CODE",
    "CCAVENUE_WORKING_KEY",
    "CCAVENUE_PAYMENT_URL",
    "CCAVENUE_ENCRYPTION_VERSION",
  ];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));

  Object.assign(process.env, {
    CCAVENUE_MODE: "test",
    CCAVENUE_MERCHANT_ID: "123",
    CCAVENUE_ACCESS_CODE: "ACCESSCODE12345678",
    CCAVENUE_WORKING_KEY: "12345678901234567890123456789012",
    CCAVENUE_ENCRYPTION_VERSION: "aes128",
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

test("CCAvenue AES-128 configuration uses the standard transaction endpoint", () => {
  const names = [
    "CCAVENUE_MODE",
    "CCAVENUE_MERCHANT_ID",
    "CCAVENUE_ACCESS_CODE",
    "CCAVENUE_WORKING_KEY",
    "CCAVENUE_PAYMENT_URL",
    "CCAVENUE_ENCRYPTION_VERSION",
  ];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));

  Object.assign(process.env, {
    CCAVENUE_MODE: "test",
    CCAVENUE_MERCHANT_ID: "123",
    CCAVENUE_ACCESS_CODE: "ACCESSCODE12345678",
    CCAVENUE_WORKING_KEY: "12345678901234567890123456789012",
    CCAVENUE_ENCRYPTION_VERSION: "aes128",
    CCAVENUE_PAYMENT_URL: "https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction",
  });

  try {
    const config = getCcavenueConfig();
    assert.equal(config.encryptionVersion, "aes128");
    assert.equal(new URL(config.paymentUrl).pathname, "/transaction/transaction.do");
  } finally {
    names.forEach((name) => {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    });
  }
});

test("CCAvenue configuration rejects a non-numeric merchant ID", () => {
  const names = [
    "CCAVENUE_MODE",
    "CCAVENUE_MERCHANT_ID",
    "CCAVENUE_ACCESS_CODE",
    "CCAVENUE_WORKING_KEY",
    "CCAVENUE_PAYMENT_URL",
    "CCAVENUE_ENCRYPTION_VERSION",
  ];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));

  Object.assign(process.env, {
    CCAVENUE_MODE: "test",
    CCAVENUE_MERCHANT_ID: "MERCHANT",
    CCAVENUE_ACCESS_CODE: "ACCESSCODE12345678",
    CCAVENUE_WORKING_KEY: "12345678901234567890123456789012",
    CCAVENUE_ENCRYPTION_VERSION: "aes256",
    CCAVENUE_PAYMENT_URL: "https://test.ccavenue.com/gTransaction.do?command=initiateTransaction",
  });

  try {
    assert.throws(() => getCcavenueConfig(), /Merchant ID is invalid/i);
  } finally {
    names.forEach((name) => {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    });
  }
});
