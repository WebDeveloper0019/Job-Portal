"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error(error);
    }
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen items-center justify-center bg-[#fff7ed] px-4 py-10">
          <section
            role="alert"
            className="w-full max-w-xl rounded-[2rem] border border-orange-200 bg-white p-8 text-center shadow-2xl shadow-orange-100"
          >
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-orange-50 text-2xl">
              ⚠️
            </div>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.28em] text-orange-600">
              KitchenJobs
            </p>
            <h1 className="mt-3 text-3xl font-black text-gray-950">
              We hit a temporary issue
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-600">
              Please try again. If this keeps happening, refresh the page or
              check your internet connection.
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-6 inline-flex rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-orange-200 transition hover:-translate-y-0.5 hover:shadow-2xl"
            >
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
