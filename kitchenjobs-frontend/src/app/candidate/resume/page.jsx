"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Download,
  Eye,
  FileText,
  RefreshCw,
  Upload,
  BriefcaseBusiness,
  TrendingUp,
  ShieldCheck,
} from "lucide-react";
import { apiFetch } from "@/lib/apiClient";

export default function CandidateResumePage() {
  const fileInputRef = useRef(null);
  const [resume, setResume] = useState(null);
  const [analytics, setAnalytics] = useState({ views: 0, downloads: 0, atsScore: 0 });
  const [applications, setApplications] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadResume = async () => {
    const [resumeResponse, applicationsResponse] = await Promise.all([
      apiFetch("/candidate/resume"),
      apiFetch("/candidate/applications?limit=1"),
    ]);
    const resumeResult = await resumeResponse.json().catch(() => ({}));
    const applicationsResult = await applicationsResponse.json().catch(() => ({}));
    if (resumeResponse.ok) {
      setResume(resumeResult.data?.resume?.originalName ? resumeResult.data.resume : null);
      setAnalytics(resumeResult.data?.analytics || {});
    }
    if (applicationsResponse.ok) {
      setApplications(applicationsResult.data?.stats?.totalApplications || 0);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadResume().catch(() => setMessage("Unable to load resume information."));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const uploadResume = async (file) => {
    if (!file) return;
    setBusy(true);
    setMessage("");
    const formData = new FormData();
    formData.append("resume", file);
    try {
      const response = await apiFetch("/candidate/resume/upload", {
        method: "POST",
        body: formData,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Resume upload failed.");
      setResume(result.data?.resume || null);
      setMessage(result.message || "Resume uploaded successfully.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openResume = () => {
    if (resume?.signedUrl) window.open(resume.signedUrl, "_blank", "noopener,noreferrer");
  };

  const formatSize = (bytes) =>
    bytes ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : "";

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-orange-100/60 blur-3xl" />

        <div className="relative z-10">
          <p className="text-sm font-semibold text-[#F97316]">
            Resume Management
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#1F2937]">
            My Resume
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Manage your resume, track recruiter activity, and improve your
            chances of getting hired faster.
          </p>
        </div>
      </section>

      {/* Resume Analytics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: "Resume Views",
            value: analytics.views || 0,
            icon: Eye,
          },
          {
            title: "Downloads",
            value: analytics.downloads || 0,
            icon: Download,
          },
          {
            title: "Applications",
            value: applications,
            icon: BriefcaseBusiness,
          },
          {
            title: "ATS Score",
            value: `${analytics.atsScore || 0}%`,
            icon: TrendingUp,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(249,115,22,0.12)]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                  <Icon size={22} />
                </div>

                <span className="text-2xl font-bold text-[#1F2937]">
                  {item.value}
                </span>
              </div>

              <p className="mt-4 text-sm font-semibold text-gray-500">
                {item.title}
              </p>
            </div>
          );
        })}
      </section>

      {/* Current Resume */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-50 text-[#F97316]">
              <FileText size={30} />
            </div>

            <div>
              <h2 className=" text-xl font-bold text-[#1F2937]">
                {resume?.originalName || "No resume uploaded"}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {resume
                  ? `Uploaded on ${new Date(
                      resume.uploadedAt
                    ).toLocaleDateString("en-IN")} • ${
                      resume.fileType || "Document"
                    } • ${formatSize(resume.size)}`
                  : "Upload a resume to start applying faster."}
              </p>

              <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
                <ShieldCheck size={14} />
                ATS Friendly Resume
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={openResume}
              disabled={!resume?.signedUrl}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 text-sm font-semibold text-[#F97316] hover:bg-orange-50 disabled:opacity-50"
            >
              <Eye size={16} />
              Preview
            </button>

            <button
              type="button"
              onClick={openResume}
              disabled={!resume?.signedUrl}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 text-sm font-semibold text-[#F97316] hover:bg-orange-50 disabled:opacity-50"
            >
              <Download size={16} />
              Download
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F97316] px-5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              <RefreshCw size={16} />
              Replace Resume
            </button>
          </div>
        </div>
      </section>

      {/* Upload Section */}
      <section className="rounded-[30px] border border-dashed border-orange-200 bg-white p-8 shadow-sm">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-orange-50 text-[#F97316]">
            <Upload size={30} />
          </div>

          <h2 className="mt-5 text-2xl font-bold text-[#1F2937]">
            Upload New Resume
          </h2>

          <p className="mt-3 text-sm leading-6 text-gray-500">
            Upload your latest resume to increase recruiter visibility and
            improve job recommendations.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={(event) => uploadResume(event.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600 disabled:opacity-60"
          >
            <Upload size={16} />
            {busy ? "Uploading..." : "Upload Resume"}
          </button>

          {message && (
            <p className="mt-3 text-sm font-medium text-gray-600">{message}</p>
          )}

          <p className="mt-3 text-xs text-gray-400">
            Supported formats: PDF, DOC, DOCX (Max 5 MB)
          </p>
        </div>
      </section>

      {/* Recruiter Activity */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <h2 className=" text-xl font-bold text-[#1F2937]">
          Recruiter Activity
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Recent actions performed by recruiters on your profile.
        </p>

        <div className="mt-6 space-y-4">
          {[
            "Taj Hotels viewed your resume",
            "Fresh Oven Cafe downloaded your resume",
            "Urban Spice Hotels shortlisted your profile",
            "The Grand Kitchen viewed your profile",
          ].map((activity) => (
            <div
              key={activity}
              className="flex items-center justify-between rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4"
            >
              <p className="text-sm font-medium text-[#1F2937]">
                {activity}
              </p>

              <span className="text-xs text-gray-500">
                2 days ago
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Resume Tips */}
      <section className="rounded-[30px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
        <h2 className=" text-xl font-bold text-[#1F2937]">
          Resume Improvement Tips
        </h2>

        <div className="mt-5 space-y-3">
          <div className="rounded-xl bg-white p-4 text-sm text-gray-600">
            ✓ Add your latest kitchen experience and responsibilities.
          </div>

          <div className="rounded-xl bg-white p-4 text-sm text-gray-600">
            ✓ Include food safety certifications and hospitality training.
          </div>

          <div className="rounded-xl bg-white p-4 text-sm text-gray-600">
            ✓ Mention cuisines, kitchen equipment, and management skills.
          </div>

          <div className="rounded-xl bg-white p-4 text-sm text-gray-600">
            ✓ Keep resume length between 1-2 pages.
          </div>
        </div>
      </section>
    </div>
  );
}
