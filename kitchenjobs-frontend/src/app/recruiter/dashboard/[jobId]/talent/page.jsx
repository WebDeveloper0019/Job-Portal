import Link from "next/link";
import { Wrench } from "lucide-react";

export default function JobTalentPoolPage() {
  return (
    <section className="mx-auto max-w-2xl rounded-[28px] border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-10">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-700">
        <Wrench className="h-7 w-7" />
      </span>
      <p className="mt-5 text-xs font-black uppercase tracking-[0.16em] text-amber-700">Temporarily unavailable</p>
      <h1 className="mt-2 text-2xl font-black text-slate-950">Talent Pool is currently closed</h1>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">
        Talent Pool is temporarily closed due to a technical issue. Sorry for the inconvenience. You can continue reviewing candidates who have applied to your jobs.
      </p>
      <Link href="../" className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-orange-500 px-5 text-sm font-black text-white hover:bg-orange-600">
        Return to applications
      </Link>
    </section>
  );
}
