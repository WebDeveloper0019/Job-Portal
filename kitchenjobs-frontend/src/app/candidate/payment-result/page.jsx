"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import SimpleLoader from "@/components/ui/kitchen/SimpleLoader";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";

function PaymentResult() {
  const { t, localeHref } = useCandidateLanguage();
  const searchParams = useSearchParams();
  const payment = searchParams.get("payment") === "success" ? "success" : searchParams.get("payment") === "cancelled" ? "cancelled" : "failed";
  const successful = payment === "success";

  useEffect(() => {
    const destination = localeHref(`/candidate/plans?payment=${payment}`);
    if (window.self !== window.top) {
      window.top.location.replace(destination);
      return undefined;
    }
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({ type: "kitchenjobs:candidate-payment-result", payment }, window.location.origin);
    }
    const timer = window.setTimeout(() => window.location.replace(destination), 900);
    return () => window.clearTimeout(timer);
  }, [localeHref, payment]);

  return <div className="mx-auto max-w-lg rounded-[30px] border border-slate-200 bg-white p-8 text-center shadow-sm">
    <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${successful ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>{successful ? <CheckCircle2 size={34} /> : <XCircle size={34} />}</div>
    <h1 className="mt-5 text-2xl font-black text-slate-950">{t(successful ? "paymentSuccessful" : payment === "cancelled" ? "paymentCancelled" : "paymentNotCompleted")}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-500">{t(successful ? "paymentSuccessfulText" : "paymentNotCompletedText")}</p>
    <Link href={localeHref(`/candidate/plans?payment=${payment}`)} className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-orange-500 px-6 text-sm font-black text-white hover:bg-orange-600">{t("returnToPlans")}</Link>
  </div>;
}

export default function CandidatePaymentResultPage() {
  const { t } = useCandidateLanguage();
  return (
    <Suspense
      fallback={
        <SimpleLoader label={t("confirmingPayment")} fullHeight />
      }
    >
      <PaymentResult />
    </Suspense>
  );
}
