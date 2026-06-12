import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";

export default function CompanyCard({ company }) {
  return (
    <Link
      href={`/companies/${company.slug}`}
      className="group relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_25px_70px_rgba(249,115,22,0.14)]"
    >
      <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-orange-100/60 blur-2xl transition group-hover:bg-orange-200/70" />

      <div className="relative z-10">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-orange-100 bg-orange-50 text-2xl font-bold text-[#F97316]">
              {company.image ? (
                <Image
                  src={company.image}
                  alt={company.name}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                company.logo
              )}
            </div>

            <div>
              <h3 className="heading-font text-xl font-bold text-[#1F2937] transition group-hover:text-[#F97316]">
                {company.name}
              </h3>

              <p className="mt-1 body-font text-sm text-gray-500">
                {company.industry}
              </p>
            </div>
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#F97316] transition group-hover:bg-[#F97316] group-hover:text-white">
            <ArrowRight size={18} />
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
            <ShieldCheck size={13} />
            Verified
          </span>

          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#F97316]">
            <Star size={13} className="fill-[#F97316]" />
            {company.rating || "4.2"}
          </span>
        </div>

        <div className="grid gap-3 rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 body-font text-sm text-gray-500">
              <BriefcaseBusiness size={16} />
              Open Jobs
            </span>

            <span className="heading-font text-sm font-bold text-[#1F2937]">
              {company.jobs}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 body-font text-sm text-gray-500">
              <MapPin size={16} />
              Location
            </span>

            <span className="body-font text-sm font-semibold text-gray-600">
              {company.location}
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <p className="body-font text-sm font-medium text-gray-400">
            Actively hiring
          </p>

          <span className="inline-flex items-center gap-1 heading-font text-sm font-bold text-[#F97316]">
            View Jobs
            <ArrowRight
              size={15}
              className="transition group-hover:translate-x-1"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}