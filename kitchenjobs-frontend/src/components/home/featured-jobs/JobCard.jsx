import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Clock3,
  IndianRupee,
  MapPin,
} from "lucide-react";

export default function JobCard({ job }) {
  return (
    <Link
      href={`/jobs/${job.id}`}
      className="group relative flex h-full min-h-[300px] flex-col overflow-hidden rounded-[28px] border border-orange-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-orange-200 hover:shadow-[0_20px_55px_rgba(249,115,22,0.12)]"
    >
      <div className="absolute -right-14 -top-14 h-32 w-32 rounded-full bg-orange-100/60 blur-2xl transition group-hover:bg-orange-200/70" />

      <div className="relative z-10 flex h-full flex-col">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-base font-bold text-[#F97316] ring-1 ring-orange-100">
              {job.company?.charAt(0) || "K"}
            </div>

            <div>
              <p className="body-font text-xs font-semibold text-gray-400">
                {job.company}
              </p>

              <h3 className="mt-1 heading-font text-lg font-bold leading-tight text-[#1F2937] transition group-hover:text-[#F97316]">
                {job.title}
              </h3>
            </div>
          </div>

          {job.featured && (
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-[#F97316]">
              <BadgeCheck size={12} />
              Featured
            </span>
          )}
        </div>

        <div className="grid gap-2.5 rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
          <Info icon={MapPin} value={job.location} />
          <Info icon={BriefcaseBusiness} value={job.type} />
          <Info icon={IndianRupee} value={job.salary} />
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-orange-100 pt-4">
          <span className="inline-flex items-center gap-1 body-font text-xs text-gray-400">
            <Clock3 size={14} />
            {job.posted}
          </span>

          <span className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-orange-50 px-3 text-xs font-bold text-[#F97316] transition group-hover:bg-[#F97316] group-hover:text-white">
            Apply
            <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}

function Info({ icon: Icon, value }) {
  return (
    <span className="inline-flex items-center gap-2 body-font text-sm text-gray-500">
      <Icon size={15} className="shrink-0 text-[#F97316]" />
      <span className="line-clamp-1">{value}</span>
    </span>
  );
}