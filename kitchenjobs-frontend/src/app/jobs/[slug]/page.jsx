"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Globe2,
  MapPin,
  Share2,
  LinkIcon,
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

const fallbackJob = {
  title: "Sous Chef",
  company: "Taj Hotels",
  location: "Delhi",
  salary: "₹35k - ₹50k/month",
  experience: "2-4 years",
  type: "Full Time",
  posted: "2 days ago",
  applicationsCount: 0,
  openings: "4 Openings",
 
  logo: "/images/dashboard/company-logo1.svg",
  skills: ["Indian Cuisine", "Kitchen Operations", "Food Safety", "Menu Planning"],
  companyLinks: [],
};

const companyLinkIcons = {
  Website: Globe2,
  LinkedIn: FaLinkedinIn,
  Instagram: FaInstagram,
  Facebook: FaFacebookF,
  Twitter: LinkIcon,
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

export default function JobDetailsPage() {
  const { slug } = useParams();
  const router = useRouter();
  const { hasHydrated } = useAppSelector((state) => state.auth);
  const applyIntentHandledRef = useRef(false);
  const [jobData, setJobData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFoundData, setNotFoundData] = useState(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [nowTick, setNowTick] = useState(0);
  const [requestKey, setRequestKey] = useState(0);
  const job = jobData || fallbackJob;
  const postedLabel = formatRelativeTime(
    job.publishedAt || job.createdAt,
    job.posted,
    nowTick
  );
  const applicantLabel = formatApplicantCount(job.applicationsCount);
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
    useJobActions(jobData?.id, {
      callbackUrl: `/jobs/${slug}`,
      onApplyIntent: () => setApplyModalOpen(true),
    });

  useEffect(() => {
    if (!slug) return;
    if (!isValidOpportunityDetailSlug(slug, "job")) {
      router.replace("/jobs");
      return;
    }
    let mounted = true;
    apiFetch(`/jobs/${encodeURIComponent(slug)}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (response.status === 404) {
          if (mounted) setNotFoundData(result.data || { similar: [] });
          return null;
        }
        if (!response.ok) {
          throw new Error(result.message || "Unable to load job.");
        }
        return result;
      })
      .then((result) => {
        if (!mounted || !result) return;
        if (result.data?.job?.type === "Internship") {
          setNotFoundData({ similar: [] });
          return;
        }
        setJobData(result.data?.job || null);
      })
      .catch((requestError) => {
        if (mounted) {
          setError(
            getUserSafeErrorMessage(
              requestError,
              "Unable to load this job. Please try again."
            )
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [requestKey, router, slug]);

  useEffect(() => {
    const initialTick = window.setTimeout(() => setNowTick(Date.now()), 0);
    const interval = window.setInterval(() => setNowTick(Date.now()), 60000);
    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!jobData?.id || !hasHydrated || applyIntentHandledRef.current) return;
    if (new URLSearchParams(window.location.search).get("apply") !== "1") return;
    const timer = window.setTimeout(() => {
      applyIntentHandledRef.current = true;
      if (startApply()) setApplyModalOpen(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hasHydrated, jobData?.id, startApply]);

  const submitApplication = async (payload) => {
    const success = await apply(payload);
    if (success) {
      setJobData((current) =>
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

  const shareJob = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: job.title, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
      }
    } catch {
      // Native share dialogs can be cancelled by the user.
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F6FBFF]">
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-[32px] border border-orange-100 bg-white p-8 text-sm text-gray-500 shadow-sm">
            <StateMessage
              type="loading"
              title="Loading job details"
              description="Fetching the latest job information and applicant count."
            />
          </div>
        </section>
      </main>
    );
  }

  if (notFoundData) {
    return (
      <OpportunityNotFound
        type="job"
        similar={notFoundData.similar || []}
      />
    );
  }

  if (error || !jobData) {
    return (
      <main className="min-h-screen bg-[#F6FBFF]">
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <StateMessage
            type="error"
            title="Job could not be loaded"
            description={error || "This job may have expired or is no longer available."}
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
                Try again
              </button>
            }
          />
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            {/* Header */}
            <section className="rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={job.logo}
                      alt={job.company}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>

                  <div>
                    <h1 className="heading-font text-3xl font-bold text-[#1F2937]">
                      {job.title}
                    </h1>

                    <p className="mt-2 text-sm font-semibold text-gray-600">
                      {job.company}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={15} />
                        {job.location}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <BriefcaseBusiness size={15} />
                        {job.experience}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={15} />
                        {postedLabel}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <Users size={15} />
                        {applicantLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={toggleSaved}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] hover:bg-orange-50"
                  >
                    <Bookmark size={18} className={saved ? "fill-current" : ""} />
                  </button>

                  <button
                    type="button"
                    onClick={shareJob}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] hover:bg-orange-50"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <InfoCard icon={Wallet} label="Salary" value={job.salary} />
                <InfoCard icon={BriefcaseBusiness} label="Job Type" value={job.type} />
                <InfoCard icon={Building2} label="Openings" value={job.openings} />
              </div>
            </section>

            {/* Job Description */}
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Job Description
              </h2>

              <FormattedJobDescription value={job.description} className="mt-4" />

              <div className="mt-6 space-y-3">
                {(job.responsibilities || []).map((item) => (
                  <p
                    key={item}
                    className="flex items-start gap-2 text-sm text-gray-600"
                  >
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0 text-[#F97316]"
                    />
                    {item}
                  </p>
                ))}
              </div>
            </section>

            {/* Skills */}
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Required Skills
              </h2>

              <div className="mt-5 flex flex-wrap gap-3">
                {job.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>

            {/* About Company */}
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                About Company
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-500">
                {job.aboutCompany ||
                  "Company information will be shared by the recruiter."}
              </p>
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-28 lg:h-fit">
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  if (startApply()) setApplyModalOpen(true);
                }}
                disabled={applied || busy === "apply"}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
              >
                {applied ? "Applied" : busy === "apply" ? "Applying..." : "Apply Now"}
              </button>

              <button
                type="button"
                onClick={toggleSaved}
                disabled={busy === "save"}
                className="mt-3 flex h-12 w-full items-center justify-center rounded-xl border border-orange-200 bg-white text-sm font-semibold text-[#F97316] hover:bg-orange-50"
              >
                {saved ? "Saved" : busy === "save" ? "Saving..." : "Save Job"}
              </button>

              <p className="mt-4 text-center text-xs text-gray-400">
                {message || "Apply safely through KitchenJobs"}
              </p>
            </section>

          <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
  <h3 className="heading-font text-lg font-bold text-[#1F2937]">
    Company Social Media
  </h3>

  <p className="mt-2 text-sm leading-6 text-gray-500">
    Follow {job.company} for hiring updates, company culture and career opportunities.
  </p>

  <div className="mt-5 grid grid-cols-2 gap-3">
    {job.companyLinks?.length ? (
      job.companyLinks.map((item) => {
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
      })
    ) : (
      <div className="lg:col-span-2 rounded-2xl border border-dashed border-orange-200 bg-orange-50/50 px-4 py-4 text-sm text-gray-500">
        The company has not added verified social links yet.
      </div>
    )}
  </div>
</section>

            <section className="rounded-[30px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
              <CalendarDays size={24} className="text-[#F97316]" />

              <h3 className="mt-4 heading-font text-lg font-bold text-[#1F2937]">
                Hiring Timeline
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                {job.hiringTimeline || "Recruiter usually responds within 3-5 working days."}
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
        opportunity={jobData}
        type="job"
        busy={busy}
        submitMessage={message}
        onClose={() => setApplyModalOpen(false)}
        onSubmit={submitApplication}
      />
    </main>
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
