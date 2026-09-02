import Link from "next/link";
import CompanyLogo from "@/components/company/CompanyLogo";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Clock3,
  IndianRupee,
  MapPin,
} from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

export default function JobCard({ job }) {
  const { language, localeHref, t } = useLanguage();
  return (
    <Link
      href={localeHref(`/jobs/${job.slug}`)}
      className="kj-card-interactive group relative flex h-full min-h-[300px] flex-col overflow-hidden p-5"
    >
      <div className="absolute -right-14 -top-14 h-32 w-32 rounded-full bg-orange-100/60 blur-2xl transition group-hover:bg-orange-200/70" />

      <div className="relative z-10 flex h-full flex-col">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-orange-50 text-base font-bold text-orange-500 ring-1 ring-orange-100">
              <CompanyLogo src={job.logo} name={job.company} sizes="48px" />
            </div>

            <div>
              <p className="body-font text-xs font-semibold text-gray-400">
                {job.company}
              </p>
              <h3 className="kj-heading mt-1 text-lg leading-tight transition group-hover:text-orange-500">
                {translateOpportunityText(job.title, language)}
              </h3>
            </div>
          </div>

          {job.featured && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-500">
              <BadgeCheck size={12} />
              {t("featured")}
            </span>
          )}
        </div>

        <div className="grid gap-2.5 rounded-2xl border border-orange-100 bg-orange-50/30 p-4">
          <Info icon={MapPin} value={translateOpportunityText(job.location, language)} />
          <Info icon={BriefcaseBusiness} value={translateOpportunityText(job.type, language)} />
          <Info icon={IndianRupee} value={translateOpportunityText(job.salary, language)} />
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-orange-100 pt-4">
          <span className="body-font inline-flex items-center gap-1 text-xs text-gray-400">
            <Clock3 size={14} />
            {translateOpportunityText(job.posted, language)}
          </span>

          <span className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-orange-50 px-3 text-xs font-bold text-orange-500 transition group-hover:bg-orange-500 group-hover:text-white">
            {t("viewJob")}
            <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}

function Info({ icon: Icon, value }) {
  return (
    <span className="body-font inline-flex items-center gap-2 text-sm text-gray-500">
      <Icon size={15} className="shrink-0 text-orange-500" />
      <span className="line-clamp-1">{value}</span>
    </span>
  );
}
