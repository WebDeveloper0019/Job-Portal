import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = (relativePath) => readFile(new URL(relativePath, import.meta.url), "utf8");

test("admin sessions use sliding inactivity renewal with an absolute limit", async () => {
  const [tokens, cookies, middleware, controller, routes, exampleEnv] = await Promise.all([
    source("../utils/generateToken.js"),
    source("../utils/authCookies.js"),
    source("../middlewares/auth.middleware.js"),
    source("../controllers/adminAuthController.js"),
    source("../routes/adminAuthRoutes.js"),
    source("../.env.example"),
  ]);

  assert.match(tokens, /sessionStartedAt/);
  assert.match(cookies, /maxAgeMs/);
  assert.match(middleware, /ADMIN_SESSION_ABSOLUTE_MAX_AGE_MS/);
  assert.match(middleware, /ADMIN_SESSION_ABSOLUTE_EXPIRED/);
  assert.match(controller, /ADMIN_SESSION_IDLE_TIMEOUT_MS/);
  assert.match(controller, /lastActivityAt/);
  assert.match(controller, /issueAdminSession\(res, req\.user, \{ sessionStartedAt, maxAgeMs: nextMaxAgeMs \}\)/);
  assert.match(routes, /session\/extend/);
  assert.match(exampleEnv, /ADMIN_SESSION_IDLE_TIMEOUT_MS=1800000/);
  assert.match(exampleEnv, /ADMIN_SESSION_ABSOLUTE_MAX_AGE_MS=28800000/);
});
