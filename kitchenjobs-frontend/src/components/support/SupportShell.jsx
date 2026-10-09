import Link from "next/link";
import { BookOpen, Headphones, MessageSquareText } from "lucide-react";

export default function SupportShell({ user, title, description, children }) {
  return (
    <main className="min-h-[70vh] bg-[#F8FAFC] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="rounded-[2rem] bg-gradient-to-br from-[#172033] to-[#253454] px-6 py-9 text-white shadow-xl sm:px-10">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-orange-300"><Headphones size={17} /> KitchenJobs Support</span>
              <h1 className="heading-font mt-3 text-3xl font-extrabold sm:text-4xl">{title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">{description}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3 text-sm">
              <span className="block text-slate-300">Signed in as</span>
              <strong>{user.name} · {user.role === "recruiter" ? "Recruiter" : "Candidate"}</strong>
            </div>
          </div>
          <nav className="mt-7 flex flex-wrap gap-3" aria-label="Support navigation">
            <Link href="/support" className="rounded-full bg-white px-4 py-2 text-sm font-bold text-[#172033]">Support home</Link>
            <Link href="/support/requests" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-bold hover:bg-white/10"><MessageSquareText size={15} /> My requests</Link>
            <Link href="/help-center" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-bold hover:bg-white/10"><BookOpen size={15} /> Help articles</Link>
          </nav>
        </div>
        <div className="mt-7">{children}</div>
      </div>
    </main>
  );
}
