import Link from "next/link";
import {
  BriefcaseBusiness,
  FileText,
  GraduationCap,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
} from "lucide-react";

const profileItems = [
  { label: "Basic Details", done: true },
  { label: "Job Preferences", done: true },
  { label: "Skills", done: false },
  { label: "Experience", done: false },
  { label: "Education", done: false },
  { label: "Resume", done: false },
];

const skills = ["Indian Cuisine", "Tandoor", "Food Safety", "Kitchen Operations"];

export default function CandidateProfilePage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-orange-100/70 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-lg shadow-orange-200">
              <UserRound size={30} />
            </div>

            <div>
              <p className="text-sm font-semibold text-[#F97316]">
                Candidate Profile
              </p>

              <h1 className="mt-1 heading-font text-3xl font-bold text-[#1F2937]">
                Rahul Sharma
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Commis Chef • Delhi • 2 years experience
              </p>
            </div>
          </div>

          <button className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600">
            <Pencil size={17} />
            Edit Profile
          </button>
        </div>
      </section>

      {/* Profile Strength */}
      <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
        <div className="grid gap-8 lg:grid-cols-[1fr_320px] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
              <Sparkles size={15} />
              Profile Strength
            </div>

            <h2 className="mt-4 heading-font text-2xl font-bold text-[#1F2937]">
              Complete your profile to get better job matches
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
              Add your skills, experience, education and resume to improve your
              visibility to hospitality recruiters.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {profileItems.map((item) => (
                <div
                  key={item.label}
                  className={`rounded-2xl border p-4 ${
                    item.done
                      ? "border-emerald-100 bg-emerald-50"
                      : "border-orange-100 bg-orange-50"
                  }`}
                >
                  <p
                    className={`text-sm font-bold ${
                      item.done ? "text-emerald-700" : "text-[#F97316]"
                    }`}
                  >
                    {item.done ? "✓" : "○"} {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-500">
                  Completion
                </p>
                <h3 className="mt-1 text-4xl font-bold text-[#1F2937]">
                  35%
                </h3>
              </div>

              <ShieldCheck size={34} className="text-[#F97316]" />
            </div>

            <div className="mt-6 h-3 overflow-hidden rounded-full bg-orange-100">
              <div className="h-full w-[35%] rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C]" />
            </div>

            <Link
              href="/candidate/resume"
              className="mt-6 flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
            >
              <Upload size={17} />
              Upload Resume
            </Link>
          </div>
        </div>
      </section>

      {/* Main Profile Sections */}
      <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* Basic Details */}
          <div className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Basic Details
              </h2>
              <button className="text-sm font-semibold text-[#F97316]">
                Edit
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Info label="Full Name" value="Rahul Sharma" />
              <Info label="Email" value="rahul@example.com" />
              <Info label="Phone" value="+91 98765 43210" />
              <Info label="Current City" value="Delhi" />
            </div>
          </div>

          {/* Job Preferences */}
          <div className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Job Preferences
              </h2>
              <button className="text-sm font-semibold text-[#F97316]">
                Edit
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Info label="Preferred Role" value="Commis Chef" />
              <Info label="Preferred Location" value="Delhi NCR" />
              <Info label="Expected Salary" value="₹25k/month" />
              <Info label="Job Type" value="Full Time" />
            </div>
          </div>

          {/* Skills */}
          <div className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Skills
              </h2>
              <button className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316]">
                <Plus size={16} />
                Add Skill
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-[#F97316]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Experience */}
          <div className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Work Experience
              </h2>
              <button className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316]">
                <Plus size={16} />
                Add
              </button>
            </div>

            <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
              <h3 className="font-bold text-[#1F2937]">
                Commis Chef
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                The Grand Kitchen • Jan 2024 - Present
              </p>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Assisted in daily kitchen preparation, inventory handling,
                hygiene maintenance and live order execution.
              </p>
            </div>
          </div>

          {/* Education */}
          <div className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Education
              </h2>
              <button className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316]">
                <Plus size={16} />
                Add
              </button>
            </div>

            <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-5">
              <h3 className="font-bold text-[#1F2937]">
                Diploma in Culinary Arts
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Delhi Institute of Hotel Management • 2023
              </p>
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-6">
          <div className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <h2 className="heading-font text-xl font-bold text-[#1F2937]">
              Resume
            </h2>

            <div className="mt-5 rounded-2xl border border-dashed border-orange-200 bg-orange-50 p-5 text-center">
              <FileText className="mx-auto text-[#F97316]" size={34} />
              <p className="mt-3 text-sm font-semibold text-[#1F2937]">
                No resume uploaded
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Upload your latest resume to apply faster.
              </p>

              <button className="mt-5 inline-flex rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white">
                Upload Resume
              </button>
            </div>
          </div>

          <div className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
            <h2 className="heading-font text-xl font-bold text-[#1F2937]">
              Career Summary
            </h2>

            <div className="mt-5 space-y-4">
              <Summary icon={BriefcaseBusiness} label="Experience" value="2 Years" />
              <Summary icon={MapPin} label="Location" value="Delhi NCR" />
              <Summary icon={GraduationCap} label="Education" value="Diploma" />
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>
      <p className="mt-2 text-sm font-bold text-[#1F2937]">{value}</p>
    </div>
  );
}

function Summary({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-orange-50 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#F97316]">
        <Icon size={19} />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-bold text-[#1F2937]">{value}</p>
      </div>
    </div>
  );
}