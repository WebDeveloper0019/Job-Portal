"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import SimpleLoader from "@/components/ui/kitchen/SimpleLoader";

function PaymentResult() {
  const searchParams = useSearchParams();
  const payment = searchParams.get("payment") === "success" ? "success" : searchParams.get("payment") === "cancelled" ? "cancelled" : "failed";
  const successful = payment === "success";

  useEffect(() => {
    const destination = `/candidate/plans?payment=${payment}`;
    if (window.self !== window.top) {
      window.top.location.replace(destination);
      return undefined;
    }
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({ type: "kitchenjobs:candidate-payment-result", payment }, window.location.origin);
    }
    const timer = window.setTimeout(() => window.location.replace(destination), 900);
    return () => window.clearTimeout(timer);
  }, [payment]);

  return <div className="mx-auto max-w-lg rounded-[30px] border border-slate-200 bg-white p-8 text-center shadow-sm">
    <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${successful ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>{successful ? <CheckCircle2 size={34} /> : <XCircle size={34} />}</div>
    <h1 className="mt-5 text-2xl font-black text-slate-950">{successful ? "Payment successful" : payment === "cancelled" ? "Payment cancelled" : "Payment not completed"}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-500">{successful ? "Your candidate plan is now active. This payment window will close automatically." : "No plan change was made. You can return to plans and try again."}</p>
    <Link href={`/candidate/plans?payment=${payment}`} className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-orange-500 px-6 text-sm font-black text-white hover:bg-orange-600">Return to plans</Link>
  </div>;
}

export default function CandidatePaymentResultPage() {
  return (
    <Suspense
      fallback={
        <SimpleLoader label="Confirming your payment..." fullHeight />
      }
    >
      <PaymentResult />
    </Suspense>
  );
}
