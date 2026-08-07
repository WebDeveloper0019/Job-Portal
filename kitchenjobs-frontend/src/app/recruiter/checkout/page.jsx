"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import RecruiterCartPanel from "@/lib/RecruiterCartPanelAdmin";
import { apiFetch } from "@/lib/apiClient";

export default function RecruiterCheckoutPage() {
  const [cart, setCart] = useState({ items: [], total: 0, ready: false });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const handleCart = useCallback((value) => setCart(value), []);

  const pay = async () => {
    if (!cart.items.length) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await apiFetch("/recruiter/billing/checkout", {
        method: "POST",
        body: JSON.stringify({ items: cart.items }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to start checkout.");
      if (
        result.data?.method !== "POST" ||
        !result.data?.fields?.encRequest ||
        !result.data?.fields?.access_code
      ) {
        throw new Error("Payment gateway details are incomplete.");
      }

      const form = document.createElement("form");
      form.method = "POST";
      form.action = result.data.url;
      form.style.display = "none";
      Object.entries(result.data.fields).forEach(([name, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = String(value || "");
        form.appendChild(input);
      });
      document.body.appendChild(form);
      form.submit();
    } catch (requestError) {
      setError(requestError.message || "Unable to start checkout.");
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto min-h-[70vh] max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-wide text-orange-600">Secure checkout</p>
      <h1 className="mt-2 text-3xl font-black text-gray-900">Review and pay</h1>
      <p className="mt-2 text-gray-600">
        You will continue to CCAvenue to choose the payment method. KitchenJobs never
        receives your card or banking credentials.
      </p>
      {error ? (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}
      <div className="mt-8">
        <RecruiterCartPanel onChange={handleCart} />
      </div>
      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <Link href="/recruiter/billing" className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700">
          Change selection
        </Link>
        <button type="button" onClick={pay} disabled={!cart.ready || !cart.items.length || submitting} className="rounded-xl bg-[#F97316] px-6 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
          {submitting ? "Opening payment..." : "Pay securely"}
        </button>
      </div>
    </main>
  );
}
