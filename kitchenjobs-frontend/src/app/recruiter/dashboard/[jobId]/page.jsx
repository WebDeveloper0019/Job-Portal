import Link from "next/link";

const candidates = [
  {
    id: "1",
    name: "Shivam Giri",
    location: "Delhi",
    experience: "Fresher",
    applied: "Today",
    match: "Strong",
    education:
      "MBA, Marketing / International Business (2024 - 2026) · Chaudhary Charan Singh University",
    skills: [
      "Data Entry",
      "Human Resources",
      "Influencer Marketing",
      "Social Media Marketing",
    ],
  },
  {
    id: "2",
    name: "Satendra Rajput",
    location: "Gwalior",
    experience: "Fresher",
    applied: "Today",
    match: "Medium",
    education:
      "B.Tech, Computer Science & Engineering (2021 - 2025) · ITM University Gwalior",
    skills: ["English", "C#", "CSS", "HTML"],
  },
];

const stages = [
  ["New", 18],
  ["Shortlisted", 5],
  ["Interview", 2],
  ["Offer", 1],
  ["Selected", 0],
  ["Rejected", 71],
];

const hiringInbox = [
  { label: "Talent Pool", count: "999+", tag: "NEW" },
  { label: "New Applications", count: 18, active: true },
  { label: "Shortlisted", count: 5 },
  { label: "Selected", count: 0 },
  { label: "Rejected", count: 71 },
  { label: "Assignments", count: 0 },
  { label: "Interviews", count: 0 },
  { label: "Messages", count: "" },
];

const matchStyles = {
  Strong: "bg-emerald-100 text-emerald-700",
  Medium: "bg-amber-100 text-amber-700",
};

export default function JobInnerDashboardPage({ params }) {
  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Link
              href="/recruiter/dashboard"
              className="text-sm font-medium text-blue-600"
            >
              Back to job posts
            </Link>

            <h1 className="mt-3 text-2xl font-semibold text-gray-900">
              Sales Executive Hiring Desk
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Track applications, interviews, and hiring progress for this job.
              Job ID: {params.jobId}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              placeholder="Search candidates"
              className="h-11 rounded-md border border-gray-200 px-4 text-sm outline-none focus:border-blue-500 sm:w-[280px]"
            />

            <button className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
              Add candidate
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stages.map(([label, count]) => (
          <button
            key={label}
            className={`rounded-lg border p-4 text-left ${
              label === "New"
                ? "border-blue-200 bg-blue-50"
                : "border-gray-200 bg-white"
            }`}
          >
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900">
              {count}
            </p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[260px_1fr_320px]">
        <aside className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="border-b border-gray-100 pb-4">
            <div className="mb-3">
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                NEW
              </span>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Talent Pool</h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600">
                999+
              </span>
            </div>
          </div>

          <nav className="mt-4 space-y-2">
            {hiringInbox.slice(1).map((item) => (
              <button
                key={item.label}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm font-medium transition ${
                  item.active
                    ? "bg-blue-50 text-blue-600"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span>{item.label}</span>

                {item.count !== "" && (
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      item.active
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-blue-600"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <main className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Candidate Pipeline
              </h2>
              <p className="text-sm text-gray-500">
                Showing candidates in the New Applications stage.
              </p>
            </div>

            <div className="flex gap-3">
              <select className="h-10 rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-blue-500">
                <option>Newest first</option>
                <option>Best match</option>
                <option>Most experienced</option>
              </select>

              <button className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700">
                Select all
              </button>
            </div>
          </div>

          {candidates.map((candidate) => (
            <article
              key={candidate.id}
              className="rounded-lg border border-gray-200 bg-white p-5"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {candidate.name}
                    </h3>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        matchStyles[candidate.match]
                      }`}
                    >
                      {candidate.match} match
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-gray-500">
                    {candidate.location} · {candidate.experience} · Applied{" "}
                    {candidate.applied}
                  </p>

                  <div className="mt-4 rounded-md bg-gray-50 p-4">
                    <p className="text-xs font-semibold uppercase text-gray-400">
                      Education
                    </p>
                    <p className="mt-1 text-sm text-gray-800">
                      {candidate.education}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {candidate.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-gray-200 bg-white px-3 py-1 text-sm text-gray-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 lg:justify-end">
                  <button className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700">
                    Message
                  </button>
                  <button className="rounded-md border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600">
                    View profile
                  </button>
                  <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white">
                    Shortlist
                  </button>
                </div>
              </div>
            </article>
          ))}
        </main>

        <aside className="space-y-4">
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-gray-900">
              Smart Filters
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Location
                </label>
                <input
                  type="text"
                  placeholder="City or state"
                  className="mt-2 h-10 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Skill
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sales, CRM"
                  className="mt-2 h-10 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Resume match
                </label>
                <select className="mt-2 h-10 w-full rounded-md border border-gray-200 px-3 text-sm outline-none focus:border-blue-500">
                  <option>Any match</option>
                  <option>Strong</option>
                  <option>Medium</option>
                </select>
              </div>

              <button className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
                Apply filters
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-gray-900">Job Health</h2>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Views</span>
                <span className="font-medium text-gray-900">13,725</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Applications</span>
                <span className="font-medium text-gray-900">93</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Conversion</span>
                <span className="font-medium text-gray-900">6.8%</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}