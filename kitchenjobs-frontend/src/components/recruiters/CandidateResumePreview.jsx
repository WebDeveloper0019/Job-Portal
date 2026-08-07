"use client";

import { Download, LockKeyhole, UnlockKeyhole, X } from "lucide-react";

const formatMonthYear = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(date);
};

const formatPeriod = (item) => {
  const start = formatMonthYear(item?.startDate);
  const end = item?.currentlyWorking || item?.currentlyStudying ? "Present" : formatMonthYear(item?.endDate);
  return [start, end].filter(Boolean).join(" – ");
};

const safeExternalUrl = (value) => {
  if (!value) return "";
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : "";
  } catch {
    return "";
  }
};

function ResumeSection({ title, children }) {
  return (
    <section className="grid gap-3 border-t border-slate-200 py-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-7">
      <h3 className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">{title}</h3>
      <div className="min-w-0 text-sm text-slate-700">{children}</div>
    </section>
  );
}

function EmptyValue({ children = "Not added" }) {
  return <p className="text-sm italic text-slate-400">{children}</p>;
}

export default function CandidateResumePreview({ candidate, jobTitle, creditsRemaining, actionId, onClose, onUnlock, onDownload }) {
  const profile = candidate.profile || {};
  const identityMasked = Boolean(candidate.identityMasked);
  const skills = [...new Set([...(candidate.skills || []), ...(profile.hospitalityDepartments || []), ...(profile.cuisineSpecializations || [])].filter(Boolean))];

  return (
    <div className="fixed inset-0 z-[10000] overflow-y-auto bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label="Candidate resume preview" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="mx-auto max-w-5xl overflow-hidden rounded-[24px] bg-slate-100 shadow-2xl">
        <div className="sticky top-0 z-20 flex flex-col gap-3 border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-orange-600">Candidate résumé</p>
            <p className="mt-1 text-sm font-semibold text-slate-600">For {jobTitle || "selected job"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-black text-slate-600">
              {creditsRemaining === null ? "Checking credits" : `${Number(creditsRemaining).toLocaleString("en-IN")} credits left`}
            </span>
            {identityMasked ? (
              <button type="button" onClick={() => onUnlock(candidate)} disabled={actionId === `unlock-${candidate.id}` || Number(creditsRemaining || 0) <= 0} className="inline-flex h-10 items-center gap-2 rounded-xl bg-orange-500 px-4 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-50"><UnlockKeyhole className="h-4 w-4" />Unlock identity · 1 credit</button>
            ) : candidate.hasResume ? (
              <button type="button" onClick={() => onDownload(candidate)} disabled={actionId === `download-${candidate.id}`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-orange-500 px-4 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-50"><Download className="h-4 w-4" />Original résumé</button>
            ) : null}
            <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-orange-50 hover:text-orange-600" aria-label="Close candidate resume"><X className="h-5 w-5" /></button>
          </div>
        </div>

        {identityMasked ? (
          <div className="mx-auto mt-5 flex max-w-[820px] items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
            <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0" />
            <div><p className="font-black">Identity protected</p><p className="mt-1 text-sm leading-6">This is a real candidate profile with personal identifiers masked. Experience and qualifications can be reviewed before using a credit.</p></div>
          </div>
        ) : null}

        <article className="mx-auto my-5 min-h-[1050px] max-w-[820px] bg-white px-6 py-8 shadow-sm sm:px-10 sm:py-10">
          <header className="pb-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-3xl font-black tracking-tight text-slate-950">{candidate.name}</h2>
                <p className="mt-2 text-base font-semibold text-slate-600">{candidate.headline || "Hospitality professional"}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500"><span>{candidate.currentCity || "Location not added"}</span><span>{candidate.experience?.label || "Fresher"}</span></div>
              </div>
              <div className="text-sm leading-6 text-slate-600 sm:text-right">
                <p>{candidate.contact?.email || candidate.maskedContact?.email || "Email hidden"}</p>
                <p>{candidate.contact?.phone || candidate.maskedContact?.phone || "Phone hidden"}</p>
              </div>
            </div>
          </header>

          <ResumeSection title="Profile">
            {profile.bio ? <p className="whitespace-pre-line leading-7">{profile.bio}</p> : <EmptyValue />}
          </ResumeSection>

          <ResumeSection title="Experience">
            {(profile.experience || []).length ? <div className="space-y-5">{profile.experience.map((item, index) => <div key={item._id || `${item.title}-${index}`}><div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between"><div><p className="font-black text-slate-900">{item.title || "Role"}</p><p className="font-semibold text-slate-600">{item.company || "Company not added"}{item.city ? ` · ${item.city}` : ""}</p></div><p className="shrink-0 text-xs font-bold text-slate-400">{formatPeriod(item)}</p></div>{item.description ? <p className="mt-2 whitespace-pre-line leading-6 text-slate-600">{item.description}</p> : null}</div>)}</div> : <EmptyValue>No experience added</EmptyValue>}
          </ResumeSection>

          <ResumeSection title="Education">
            {(profile.education || []).length ? <div className="space-y-4">{profile.education.map((item, index) => <div key={item._id || `${item.course}-${index}`}><div className="flex flex-col gap-1 sm:flex-row sm:justify-between"><div><p className="font-black text-slate-900">{item.course || item.level || "Education"}</p><p className="text-slate-600">{item.institute || "Institute not added"}{item.city ? ` · ${item.city}` : ""}</p></div><p className="shrink-0 text-xs font-bold text-slate-400">{[item.startYear, item.currentlyStudying ? "Present" : item.endYear].filter(Boolean).join(" – ")}</p></div>{item.score ? <p className="mt-1 text-xs font-semibold text-slate-500">Score: {item.score}</p> : null}</div>)}</div> : <EmptyValue>No education added</EmptyValue>}
          </ResumeSection>

          <ResumeSection title="Skills">
            {skills.length ? <div className="flex flex-wrap gap-2">{skills.map((item) => <span key={item} className="rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700">{item}</span>)}</div> : <EmptyValue />}
          </ResumeSection>

          <ResumeSection title="Languages">
            {(profile.languages || []).length ? <p className="leading-7">{profile.languages.join(" · ")}</p> : <EmptyValue />}
          </ResumeSection>

          {(profile.certifications || []).length ? <ResumeSection title="Certifications"><div className="space-y-3">{profile.certifications.map((item, index) => { const credentialUrl = safeExternalUrl(item.credentialUrl); return <div key={item._id || `${item.name}-${index}`}><p className="font-black text-slate-900">{item.name}</p><p className="text-slate-600">{item.issuer || "Issuer not added"}{item.issuedAt ? ` · ${formatMonthYear(item.issuedAt)}` : ""}</p>{credentialUrl ? <a href={credentialUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-sky-600">View credential</a> : null}</div>; })}</div></ResumeSection> : null}

          {(profile.projects || []).length ? <ResumeSection title="Projects"><div className="space-y-5">{profile.projects.map((item, index) => { const projectUrl = safeExternalUrl(item.url); return <div key={item._id || `${item.title}-${index}`}><p className="font-black text-slate-900">{item.title}</p>{item.role ? <p className="font-semibold text-slate-600">{item.role}</p> : null}{item.description ? <p className="mt-2 whitespace-pre-line leading-6 text-slate-600">{item.description}</p> : null}{projectUrl ? <a href={projectUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-xs font-bold text-sky-600">Open project</a> : null}</div>; })}</div></ResumeSection> : null}

          {(profile.workSamples || []).length ? <ResumeSection title="Portfolio"><div className="space-y-3">{profile.workSamples.map((item, index) => { const sampleUrl = safeExternalUrl(item.url); return <div key={item._id || `${item.title}-${index}`}><p className="font-black text-slate-900">{item.title}</p><p className="text-slate-500">{item.type || "Work sample"}</p>{sampleUrl ? <a href={sampleUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-sky-600">Open work sample</a> : null}</div>; })}</div></ResumeSection> : null}

          {(profile.achievements || []).length ? <ResumeSection title="Achievements"><div className="space-y-3">{profile.achievements.map((item, index) => <div key={item._id || `${item.title}-${index}`}><p className="font-black text-slate-900">{item.title}</p>{item.description ? <p className="mt-1 leading-6 text-slate-600">{item.description}</p> : null}</div>)}</div></ResumeSection> : null}

          <ResumeSection title="Contact">
            <div className="space-y-1"><p>Email: <span className="font-bold">{candidate.contact?.email || candidate.maskedContact?.email || "Hidden"}</span></p><p>Phone: <span className="font-bold">{candidate.contact?.phone || candidate.maskedContact?.phone || "Hidden"}</span></p>{identityMasked ? <p className="mt-2 text-xs font-bold text-amber-700">Unlock this candidate to reveal identity and direct links.</p> : null}</div>
          </ResumeSection>
        </article>
      </div>
    </div>
  );
}
