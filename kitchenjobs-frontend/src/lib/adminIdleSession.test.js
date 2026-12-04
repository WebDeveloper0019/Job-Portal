import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = (relativePath) => readFile(new URL(relativePath, import.meta.url), "utf8");

test("admin activity renews the secure session without background polling", async () => {
  const shell = await source("../components/admin/AdminShell.jsx");
  assert.match(shell, /admin-auth\/session\/extend/);
  assert.match(shell, /lastActivityAt: now/);
  assert.match(shell, /\["pointerdown", "keydown", "touchstart"\]/);
  assert.doesNotMatch(shell, /mousemove/);
  assert.match(shell, /minimumExtensionIntervalMs = 5 \* 60 \* 1000/);
});
