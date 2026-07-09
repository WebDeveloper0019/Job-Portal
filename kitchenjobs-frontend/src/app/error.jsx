"use client";

import { useEffect } from "react";
import { StateMessage } from "@/components/ui/kitchen";

export default function GlobalRouteError({ error, reset }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error(error);
    }
  }, [error]);

  return (
    <main className="kj-section min-h-[70vh]">
      <div className="kj-container">
        <StateMessage
          type="error"
          title="Something did not load correctly"
          description="Please try again. If the issue continues, your connection may be unstable or the KitchenJobs server may be temporarily unavailable."
          action={
            <button type="button" onClick={reset} className="kj-button-primary">
              Try again
            </button>
          }
        />
      </div>
    </main>
  );
}
