import test from "node:test";
import assert from "node:assert/strict";
import {
  getFieldErrors,
  getFriendlyErrorMessage,
} from "./apiErrors.js";

test("session errors use clear next-step language", () => {
  assert.equal(
    getFriendlyErrorMessage({
      code: "SESSION_REVOKED",
      message: "Unauthorized. User not found or inactive.",
    }),
    "Your session is no longer active. Please sign in again."
  );
});

test("legacy technical messages are translated", () => {
  assert.equal(
    getFriendlyErrorMessage("Invalid or missing CSRF token."),
    "Your security session has expired. Refresh the page and try again."
  );
});

test("safe backend messages and field errors are preserved", () => {
  assert.equal(
    getFriendlyErrorMessage({ message: "Please enter a valid email address." }),
    "Please enter a valid email address."
  );
  assert.deepEqual(
    getFieldErrors({ fieldErrors: { email: "Email is already registered." } }),
    { email: "Email is already registered." }
  );
});
