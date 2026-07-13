"use client";

import Link from "next/link";
import RecruiterCartPanel from "@/components/billing/RecruiterCartPanel";

export default function RecruiterCartPage() {
  return <main className="mx-auto min-h-[70vh] max-w-4xl px-4 py-10 sm:px-6">
    <p className="text-sm font-bold uppercase tracking-wide text-orange-600">Recruiter cart</p>
    <h1 className="mt-2 text-3xl font-black text-gray-900">Review your selections</h1>
    <p className="mt-2 text-gray-600">One item from each category can be combined in a single secure payment.</p>
    <div className="mt-8"><RecruiterCartPanel removable /></div>
    <div className="mt-6 flex flex-wrap justify-between gap-3"><Link href="/recruiter/billing" className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700">Continue shopping</Link><Link href="/recruiter/checkout" className="rounded-xl bg-[#F97316] px-5 py-3 text-sm font-bold text-white">Proceed to checkout</Link></div>
  </main>;
}
