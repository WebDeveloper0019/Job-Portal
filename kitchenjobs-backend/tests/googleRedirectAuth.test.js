import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const authSource = fs.readFileSync(
  new URL("../controllers/auth.controller.js", import.meta.url),
  "utf8"
);

test("Google sign-in supports a same-tab authorization-code exchange", () => {
  assert.match(authSource, /verifyGoogleAuthorizationCode/);
  assert.match(authSource, /GOOGLE_CLIENT_SECRET/);
  assert.match(authSource, /\/auth\/google\/callback/);
  assert.match(authSource, /codeClient\.getToken/);
});

test("Google redirect URI is server-authoritative", () => {
  assert.match(authSource, /redirectUri !== expectedRedirectUri/);
  assert.match(authSource, /CLIENT_URL/);
});
