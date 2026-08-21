"use client";

import Link from "next/link";
import CompanyLogo from "@/components/company/CompanyLogo";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Bookmark,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Globe2,
  LinkIcon,
  MapPin,
  Share2,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa";
import { apiFetch } from "@/lib/apiClient";
import { useJobActions } from "@/hooks/useJobActions";
import GuestActionAuthPrompt from "@/components/auth/GuestActionAuthPrompt";
import OpportunityNotFound from "@/components/jobs/OpportunityNotFound";
import FormattedJobDescription from "@/components/jobs/FormattedJobDescription";
import ApplyOpportunityModal from "@/components/jobs/ApplyOpportunityModal";
import { isValidOpportunityDetailSlug } from "@/lib/opportunityUrl";
import { StateMessage } from "@/components/ui/kitchen";
import { useAppSelector } from "@/redux/hooks";
import { getUserSafeErrorMessage } from "@/lib/apiErrors";
import { useCandidateLanguage } from "@/components/candidate/CandidateLanguageProvider";
import { translateOpportunityText } from "@/lib/opportunityTranslation";

const formatDate = (value) => {
  if (!value) return "Not specified";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const formatRelativeTime = (value, fallback = "", now = Date.now()) => {
  if (!value) return fallback;
  if (!now) return fallback;
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return fallback;

  const diffSeconds = Math.max(0, Math.floor((now - time) / 1000));
  if (diffSeconds < 60) return "Just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} ${diffMinutes === 1 ? "minute" : "minutes"} ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
  }

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return `${diffMonths} ${diffMonths === 1 ? "month" : "months"} ago`;
  }

  const diffYears = Math.floor(diffMonths / 12);
  return `${diffYears} ${diffYears === 1 ? "year" : "years"} ago`;
};

const formatApplicantCount = (count = 0) => {
  const total = Number(count) || 0;
  return `${total.toLocaleString("en-IN")} ${
    total === 1 ? "applicant" : "applicants"
  }`;
};

export default function InternshipDetailsPage() {
  const { t, language } = useCandidateLanguage();
  const { slug } = useParams();
  const router = useRouter();
  const { hasHydrated } = useAppSelector((state) => state.auth);
  const applyIntentHandledRef = useRef(false);
  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFoundData, setNotFoundData] = useState(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [nowTick, setNowTick] = useState(0);
  const [requestKey, setRequestKey] = useState(0);
  const postedLabel = internship
    ? formatRelativeTime(
        internship.publishedAt || internship.createdAt,
        internship.posted,
        nowTick
      )
    : "";
  const applicantLabel = formatApplicantCount(internship?.applicationsCount);
  const {
    applied,
    apply,
    authPrompt,
    busy,
    dismissAuthPrompt,
    message,
    saved,
    startApply,
    toggleSaved,
  } =
    useJobActions(internship?.id, {
      callbackUrl: `/internships/${slug}`,
      onApplyIntent: () => setApplyModalOpen(true),
    });

  useEffect(() => {
    if (!slug) return;
    if (!isValidOpportunityDetailSlug(slug, "internship")) {
      router.replace("/internships");
      return;
    }
    let active = true;
    apiFetch(`/jobs/${encodeURIComponent(slug)}?language=${encodeURIComponent(language)}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (response.status === 404) {
          if (active) setNotFoundData(result.data || { similar: [] });
          return null;
        }
        if (!response.ok) {
          throw new Error(result.message || t("internshipUnavailable"));
        }
        if (result.data?.job?.type !== "Internship") {
          if (active) setNotFoundData({ similar: [] });
          return null;
        }
        return result.data.job;
      })
      .then((data) => {
        if (active && data) setInternship(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getUserSafeErrorMessage(
              requestError,
              t("internshipUnavailable")
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language, requestKey, router, slug, t]);

  useEffect(() => {
    const initialTick = window.setTimeout(() => setNowTick(Date.now()), 0);
    const interval = window.setInterval(() => setNowTick(Date.now()), 60000);
    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!internship?.id || !hasHydrated || applyIntentHandledRef.current) return;
    if (new URLSearchParams(window.location.search).get("apply") !== "1") return;
    const timer = window.setTimeout(() => {
      applyIntentHandledRef.current = true;
      if (startApply()) setApplyModalOpen(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hasHydrated, internship?.id, startApply]);

  const submitApplication = async (payload) => {
    const success = await apply(payload);
    if (success) {
      setInternship((current) =>
        current
          ? {
              ...current,
              applicationsCount: Number(current.applicationsCount || 0) + 1,
            }
          : current
      );
    }
    return success;
  };

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: internship.title,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
      }
    } catch {
      // Native share dialogs may be cancelled.
    }
  };

  if (notFoundData) {
    return (
      <OpportunityNotFound
        type="internship"
        similar={notFoundData.similar || []}
      />
    );
  }

  if (loading || error || !internship) {
    return (
      <main className="min-h-screen bg-[#F6FBFF]">
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {loading ? (
            <StateMessage
              type="loading"
              title={t("loadingInternshipDetails")}
              description="Fetching the latest internship information and applicant count."
            />
          ) : (
            <StateMessage
              type="error"
              title={t("internshipsLoadError")}
              description={
                error ||
                t("internshipUnavailable")
              }
              action={
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setError("");
                    setNotFoundData(null);
                    setRequestKey((current) => current + 1);
                  }}
                  className="kj-button-primary"
                >
                  {t("tryAgain")}
                </button>
              }
            />
          )}
        </section>
      </main>
    );
  }

  const details = internship.internshipDetails || {};
  const companyLinkIcons = {
    Website: Globe2,
    LinkedIn: FaLinkedinIn,
    Instagram: FaInstagram,
    Facebook: FaFacebookF,
    Twitter: LinkIcon,
  };
  const outcomes = details.learningOutcomes?.length
    ? details.learningOutcomes
    : internship.skills;

  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            <section className="rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <CompanyLogo src={internship.logo} name={internship.company} sizes="64px" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="heading-font text-3xl font-bold text-[#1F2937]">
                        {translateOpportunityText(internship.title, language)}
                      </h1>
                      {details.certificateProvided && (
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                          {t("certificateIncluded")}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-semibold text-gray-600">
                      {internship.company}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={15} />
                        {translateOpportunityText(internship.location, language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={15} />
                        {translateOpportunityText(internship.duration, language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={15} />
                        {translateOpportunityText(postedLabel, language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={15} />
                        {translateOpportunityText(applicantLabel, language)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={toggleSaved}
                    disabled={busy === "save"}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 text-[#F97316] hover:bg-orange-50"
                    aria-label={t("saveInternship")}
                  >
                    <Bookmark size={18} className={saved ? "fill-current" : ""} />
                  </button>
                  <button
                    type="button"
                    onClick={share}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 text-[#F97316] hover:bg-orange-50"
                    aria-label={t("shareInternship")}
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <InfoCard icon={Wallet} label={t("monthlyStipend")} value={translateOpportunityText(internship.salary, language)} />
                <InfoCard icon={CalendarDays} label={t("duration")} value={translateOpportunityText(internship.duration, language)} />
                <InfoCard icon={Building2} label={t("openings")} value={translateOpportunityText(internship.openings, language)} />
              </div>
            </section>

            <section className="overflow-hidden rounded-[30px] border border-orange-100 bg-white shadow-sm">
              <DetailSection title={t("internshipDescription")} first>
                <FormattedJobDescription value={internship.description} />
                <Checklist items={internship.responsibilities} />
              </DetailSection>

              <DetailSection title={t("whatYouWillLearn")}>
                <div className="grid gap-3 sm:grid-cols-2">
                  {outcomes.map((item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4 text-sm font-semibold text-[#1F2937]"
                    >
                      {translateOpportunityText(item, language)}
                    </div>
                  ))}
                </div>
              </DetailSection>

              <DetailSection title={t("whoCanApply")}>
                <Checklist items={internship.requirements} compact />
              </DetailSection>

              <DetailSection title={t("perksBenefits")}>
                <Checklist items={internship.benefits} compact />
              </DetailSection>

              <DetailSection title={t("aboutCompany")}>
                <p className="text-sm leading-7 text-gray-500">
                  {internship.aboutCompany ||
                    t("companyInfoLater")}
                </p>
              </DetailSection>
            </section>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-28 lg:h-fit">
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  if (startApply()) setApplyModalOpen(true);
                }}
                disabled={applied || busy === "apply"}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600 disabled:opacity-70"
              >
                {applied
                  ? t("applied")
                  : busy === "apply"
                    ? t("applying")
                    : t("applyNow")}
              </button>
              <button
                type="button"
                onClick={toggleSaved}
                disabled={busy === "save"}
                className="mt-3 flex h-12 w-full items-center justify-center rounded-xl border border-orange-200 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
              >
                {saved ? t("saved") : busy === "save" ? t("saving") : t("saveInternshipButton")}
              </button>
              <p className="mt-4 text-center text-xs text-gray-400">
                {message || t("applySafely")}
              </p>
            </section>

            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h3 className="heading-font text-lg font-bold text-[#1F2937]">
                {t("importantDates")}
              </h3>
              <div className="mt-4 space-y-4 text-sm">
                <Detail label={t("startDate")} value={formatDate(details.startDate)} />
                <Detail
                  label={t("applyBy")}
                  value={formatDate(details.applicationDeadline)}
                />
                <Detail
                  label={t("trainingMode")}
                  value={
                    details.trainingMode
                      ? details.trainingMode[0].toUpperCase() +
                        details.trainingMode.slice(1)
                      : t("onsite")
                  }
                />
              </div>
            </section>

            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h3 className="heading-font text-lg font-bold text-[#1F2937]">
                {t("companySocialMedia")}
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {t("companySocialText", { company: internship.company })}
              </p>
              {internship.companyLinks?.length ? (
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {internship.companyLinks.map((item) => {
                    const Icon = companyLinkIcons[item.name] || LinkIcon;
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-orange-50 hover:text-[#F97316]"
                      >
                        <Icon size={17} className="text-[#F97316]" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-orange-200 bg-orange-50/50 px-4 py-4 text-sm text-gray-500">
                  {t("noSocialLinks")}
                </div>
              )}
            </section>

            <section className="rounded-[30px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
              <GraduationCap size={24} className="text-[#F97316]" />
              <h3 className="mt-4 heading-font text-lg font-bold text-[#1F2937]">
                {t("careerBenefits")}
              </h3>
              <div className="mt-4 space-y-2 text-sm text-gray-600">
                {details.certificateProvided && <p>✓ {t("completionCertificate")}</p>}
                {details.letterOfRecommendation && <p>✓ {t("recommendationLetter")}</p>}
                {details.prePlacementOffer && <p>✓ {t("prePlacementOpportunity")}</p>}
                {!details.certificateProvided &&
                  !details.letterOfRecommendation &&
                  !details.prePlacementOffer && <p>{t("handsOnIndustryTraining")}</p>}
              </div>
            </section>

            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <Sparkles size={22} className="text-[#F97316]" />
              <h3 className="mt-3 heading-font text-lg font-bold text-[#1F2937]">
                {t("applicationTip")}
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {t("applicationTipText")}
              </p>
            </section>
          </aside>
        </div>
      </section>
      <GuestActionAuthPrompt
        {...authPrompt}
        onClose={dismissAuthPrompt}
      />
      <ApplyOpportunityModal
        open={applyModalOpen}
        opportunity={internship}
        type="internship"
        busy={busy}
        submitMessage={message}
        onClose={() => setApplyModalOpen(false)}
        onSubmit={submitApplication}
      />
    </main>
  );
}

function DetailSection({ title, children, first = false }) {
  return (
    <div
      className={`p-6 lg:p-7 ${
        first ? "" : "border-t border-orange-100"
      }`}
    >
      <h2 className="heading-font text-xl font-bold text-[#1F2937]">{title}</h2>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Checklist({ items = [], compact = false }) {
  return (
    <div className={`${compact ? "" : "mt-5"} space-y-3`}>
      {items.map((item) => (
        <p key={item} className="flex items-start gap-2 text-sm text-gray-600">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#F97316]" />
          {item}
        </p>
      ))}
    </div>
  );
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
      <Icon size={19} className="text-[#F97316]" />
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold text-[#1F2937]">{value}</p>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-gray-400">{label}</span>
      <span className="text-right font-semibold text-gray-700">{value}</span>
    </div>
  );
}
