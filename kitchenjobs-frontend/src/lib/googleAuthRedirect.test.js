import assert from "node:assert/strict";
import test from "node:test";

import { subscribeToGoogleAuthReturn } from "./googleAuthRedirect.js";

test("Google loading state can reset after browser Back restores the page", () => {
  const browserWindow = new EventTarget();
  const browserDocument = new EventTarget();
  browserDocument.visibilityState = "hidden";
  let resetCount = 0;

  const unsubscribe = subscribeToGoogleAuthReturn(
    () => { resetCount += 1; },
    browserWindow,
    browserDocument
  );

  browserWindow.dispatchEvent(new Event("pageshow"));
  browserWindow.dispatchEvent(new Event("popstate"));
  browserDocument.dispatchEvent(new Event("visibilitychange"));
  assert.equal(resetCount, 2);

  browserDocument.visibilityState = "visible";
  browserDocument.dispatchEvent(new Event("visibilitychange"));
  assert.equal(resetCount, 3);

  unsubscribe();
  browserWindow.dispatchEvent(new Event("pageshow"));
  assert.equal(resetCount, 3);
});
