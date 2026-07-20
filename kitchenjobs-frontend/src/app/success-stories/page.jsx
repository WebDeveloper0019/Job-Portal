import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  FileText,
  Search,
  UserRoundCheck,
} from "lucide-react";

const candidateSteps = [
  {
    icon: UserRoundCheck,
    title: "Create a focused profile",
    description:
      "Add your hospitality experience, skills, preferred location and role interests.",
  },
  {
    icon: Search,
    title: "Find relevant openings",
    description:
      "Use role, location and job-type filters to narrow the published listings.",
  },
  {
    icon: FileText,
    title: "Apply and track progress",
    description:
      "Submit applications and follow their status from your candidate dashboard.",
  },
];

export default function PlatformGuidePage() {
  return (
    <main className="min-h-screen bg-[#FFFBF7] text-slate-950">
      <section className="border-b border-orange-100 bg-[#FFF7ED]">
        <div className="mx-auto max-w-6xl px-5 py-20 lg:px-8">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-orange-600">
            Platform guide
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-black tracking-tight md:text-5xl">
            How KitchenJobs supports hospitality hiring
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
            This page explains the available candidate and recruiter workflows.
            Customer outcomes and testimonials will appear only after they can be
            backed by verified production data and publication consent.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          {candidateSteps.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                <Icon size={22} />
              </span>
              <h2 className="mt-5 text-xl font-black">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-5 pb-20 md:grid-cols-2 lg:px-8">
        <div className="rounded-3xl bg-slate-950 p-8 text-white">
          <Search className="text-orange-400" size={30} />
          <h2 className="mt-5 text-2xl font-black">For candidates</h2>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            Browse published roles, maintain your profile, save jobs and track applications.
          </p>
          <Link href="/jobs" className="mt-6 inline-flex items-center gap-2 font-black text-orange-400">
            Browse jobs <ArrowRight size={16} />
          </Link>
        </div>
        <div className="rounded-3xl border border-orange-100 bg-white p-8">
          <BriefcaseBusiness className="text-orange-600" size={30} />
          <h2 className="mt-5 text-2xl font-black">For employers</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Publish jobs, review applications, manage an ATS pipeline and schedule interviews.
          </p>
          <Link href="/recruiter" className="mt-6 inline-flex items-center gap-2 font-black text-orange-600">
            Explore recruiter tools <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
