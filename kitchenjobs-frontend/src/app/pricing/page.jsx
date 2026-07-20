import Link from "next/link";
import PricingCatalog from "@/components/billing/PricingCatalog";

export const metadata = { title: "Recruiter Pricing | KitchenJobs", description: "Job listing, resume database and rules-based automated matching plans for hospitality recruiters." };

export default function PublicPricingPage() {
  return <main className="bg-gray-50">
    <section className="border-b border-gray-200 bg-white px-4 py-14 text-center sm:px-6"><p className="text-sm font-bold uppercase tracking-wide text-orange-600">KitchenJobs recruiter pricing</p><h1 className="mx-auto mt-3 max-w-3xl text-4xl font-black tracking-tight text-gray-900">Pay only for the hiring tools you need</h1><p className="mx-auto mt-4 max-w-2xl text-gray-600">Choose a ready-made job plan or customize listings, resume database access and rules-based match credits.</p><div className="mt-6 flex justify-center gap-3"><Link href="/recruiter/register" className="rounded-xl bg-[#F97316] px-5 py-3 text-sm font-bold text-white">Create recruiter account</Link><Link href="/recruiter" className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700">Recruiter login</Link></div></section>
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6"><PricingCatalog /></section>
  </main>;
}
