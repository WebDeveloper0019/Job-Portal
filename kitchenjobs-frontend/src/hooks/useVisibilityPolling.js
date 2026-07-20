"use client";

import { useEffect, useRef } from "react";

export function useVisibilityPolling(
  callback,
  { intervalMs = 45000, minimumGapMs = 5000, runOnMount = true } = {}
) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    let lastRunAt = 0;

    const run = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastRunAt < minimumGapMs) return;
      lastRunAt = now;
      Promise.resolve(callbackRef.current()).catch(() => {
        // The owning component presents its own polling error state.
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") run();
    };

    const initialTimer = runOnMount ? window.setTimeout(run, 0) : null;
    const interval = window.setInterval(run, intervalMs);
    window.addEventListener("focus", run);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (initialTimer !== null) window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      window.removeEventListener("focus", run);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [intervalMs, minimumGapMs, runOnMount]);
}
