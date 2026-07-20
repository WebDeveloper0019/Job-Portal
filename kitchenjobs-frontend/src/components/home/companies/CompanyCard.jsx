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
      className="kj-card-interactive group relative block overflow-hidden p-6"
    >
      <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-orange-100/60 blur-2xl transition group-hover:bg-orange-200/70" />

      <div className="relative z-10">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-orange-100 bg-orange-50 text-2xl font-bold text-orange-500">
              {company.image ? (
                <Image
                  src={company.image}
                  alt={company.name}
                  fill
                  unoptimized
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                company.logo
              )}
            </div>

            <div className="min-w-0">
              <h3 className="kj-heading truncate text-xl transition group-hover:text-orange-500">
                {company.name}
              </h3>
              <p className="body-font mt-1 truncate text-sm text-gray-500">
                {company.industry}
              </p>
            </div>
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-500 transition group-hover:bg-orange-500 group-hover:text-white">
            <ArrowRight size={18} />
          </div>
        </div>

        {company.verified || company.rating ? (
          <div className="mb-5 flex flex-wrap gap-2">
            {company.verified ? (
              <Badge icon={ShieldCheck} tone="success">Verified</Badge>
            ) : null}
            {company.rating ? <Badge icon={Star}>{company.rating}</Badge> : null}
          </div>
        ) : null}

        <div className="grid gap-3 rounded-2xl border border-orange-100 bg-orange-50/30 p-4">
          <Metric icon={BriefcaseBusiness} label="Open Jobs" value={company.jobs} />
          <Metric icon={MapPin} label="Location" value={company.location} />
        </div>

        <div className="mt-6 flex items-center justify-between">
          <p className="body-font text-sm font-medium text-gray-400">
            {company.activelyHiring ? "Actively hiring" : "Company profile"}
          </p>
          <span className="kj-heading inline-flex items-center gap-1 text-sm text-orange-500">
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

function Badge({ children, icon: Icon, tone = "brand" }) {
  const toneClass =
    tone === "success"
      ? "bg-emerald-50 text-emerald-600"
      : "bg-orange-50 text-orange-500";

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${toneClass}`}>
      <Icon size={13} className={Icon === Star ? "fill-current" : undefined} />
      {children}
    </span>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="body-font inline-flex items-center gap-2 text-sm text-gray-500">
        <Icon size={16} />
        {label}
      </span>
      <span className="kj-heading truncate text-sm">{value}</span>
    </div>
  );
}
