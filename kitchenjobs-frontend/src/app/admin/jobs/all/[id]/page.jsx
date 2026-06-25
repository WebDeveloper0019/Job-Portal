import Link from "next/link";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  Flag,
  IndianRupee,
  Mail,
  MapPin,
  Pencil,
  ShieldCheck,
  Star,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";

const jobs = [
  {
    id: "sous-chef",
    title: "Sous Chef",
    company: "Taj Hotels",
    recruiterId: "taj-hotels",
    recruiterName: "Amit Malhotra",
    recruiterEmail: "hr@tajhotels.com",
    location: "Delhi",
    salary: "₹45k - ₹65k/month",
    type: "Full Time",
    department: "Kitchen Operations",
    experience: "5-8 Years",
    status: "Active",
    featured: "Yes",
    posted: "20 Jun 2026",
    expiry: "20 Jul 2026",
    views: "12,480",
    applications: 248,
    shortlisted: 42,
    reports: 0,
  },
  {
    id: "pastry-chef",
    title: "Pastry Chef",
    company: "The Oberoi",
    recruiterId: "the-oberoi",
    recruiterName: "Priya HR Team",
    recruiterEmail: "hr@theoberoi.com",
    location: "Mumbai",
    salary: "₹35k - ₹55k/month",
    type: "Full Time",
    department: "Bakery",
    experience: "3-6 Years",
    status: "Pending",
    featured: "No",
    posted: "24 Jun 2026",
    expiry: "24 Jul 2026",
    views: "8,210",
    applications: 186,
    shortlisted: 31,
    reports: 1,
  },
  {
    id: "commis-chef",
    title: "Commis Chef",
    company: "Barbeque Nation",
    recruiterId: "barbeque-nation",
    recruiterName: "Recruitment Manager",
    recruiterEmail: "jobs@barbequenation.com",
    location: "Bengaluru",
    salary: "₹18k - ₹28k/month",
    type: "Full Time",
    department: "Hot Kitchen",
    experience: "1-3 Years",
    status: "Active",
    featured: "No",
    posted: "23 Jun 2026",
    expiry: "23 Jul 2026",
    views: "6,910",
    applications: 132,
    shortlisted: 18,
    reports: 0,
  },
  {
    id: "kitchen-supervisor",
    title: "Kitchen Supervisor",
    company: "Spice Villa",
    recruiterId: "spice-villa",
    recruiterName: "Operations HR",
    recruiterEmail: "hr@spicevilla.com",
    location: "Jaipur",
    salary: "₹40k - ₹70k/month",
    type: "Full Time",
    department: "Management",
    experience: "6-9 Years",
    status: "Reported",
    featured: "Yes",
    posted: "18 Jun 2026",
    expiry: "18 Jul 2026",
    views: "9,860",
    applications: 94,
    shortlisted: 12,
    reports: 4,
  },
];

const skills = [
  "Kitchen Operations",
  "Food Safety",
  "Team Management",
  "Menu Planning",
  "Inventory Control",
  "Indian Cuisine",
];

const applications = [
  {
    id: "rahul-sharma",
    candidate: "Rahul Sharma",
    experience: "6 Years",
    match: "92%",
    status: "Shortlisted",
    applied: "24 Jun 2026",
  },
  {
    id: "priya-mehta",
    candidate: "Priya Mehta",
    experience: "4 Years",
    match: "86%",
    status: "Pending",
    applied: "24 Jun 2026",
  },
  {
    id: "aman-verma",
    candidate: "Aman Verma",
    experience: "2 Years",
    match: "78%",
    status: "Reviewed",
    applied: "23 Jun 2026",
  },
];

const timeline = [
  ["Job Created", "Recruiter submitted the job for admin review.", "20 Jun 2026, 09:30 AM"],
  ["Admin Approved", "Job listing was approved and published.", "20 Jun 2026, 11:15 AM"],
  ["Featured Enabled", "Job was promoted as a featured listing.", "21 Jun 2026, 10:00 AM"],
  ["Applications Started", "Candidates started applying from search results.", "21 Jun 2026, 02:20 PM"],
];

function slugify(value = "") {
  return value.toLowerCase().trim().replaceAll(" ", "-");
}

function StatCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <Icon size={17} />
        </div>
        <div>
          <p className="text-[11px] font-medium text-gray-500">{title}</p>
          <h3 className="mt-0.5 text-sm font-bold text-gray-900">{value}</h3>
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, description, children, action }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          {description && (
            <p className="mt-1 text-xs text-gray-500">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export default async function ViewJobPage({ params }) {
  const { id } = await params;

  const job =
    jobs.find((item) => item.id === id || slugify(item.title) === id) ||
    jobs[0];

  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <Link
          href="/admin/jobs/all"
          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
        >
          <ArrowLeft size={14} />
          Back to All Jobs
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="mt-2 text-xs font-medium text-orange-600">Job Details</p>
            <h1 className="mt-1 text-xl font-bold text-gray-900">
              {job.title}
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              {job.company} • {job.location} • Posted {job.posted}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-600">
                {job.status}
              </span>
              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-600">
                {job.featured === "Yes" ? "Featured Job" : "Standard Job"}
              </span>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-600">
                {job.type}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-orange-200 hover:text-orange-600">
              <Pencil size={14} />
              Edit Job
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600">
              <Star size={14} />
              Feature Job
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600">
              <XCircle size={14} />
              Suspend
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Eye} title="Job Views" value={job.views} />
        <StatCard icon={FileText} title="Applications" value={job.applications} />
        <StatCard icon={UserCheck} title="Shortlisted" value={job.shortlisted} />
        <StatCard icon={Flag} title="Reports" value={job.reports} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard title="Job Information" description="Core job listing details.">
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2 text-gray-700">
              <BriefcaseBusiness size={13} className="text-gray-400" /> {job.title}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Building2 size={13} className="text-gray-400" /> {job.department}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <MapPin size={13} className="text-gray-400" /> {job.location}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <IndianRupee size={13} className="text-gray-400" /> {job.salary}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Clock3 size={13} className="text-gray-400" /> {job.experience}
            </p>
          </div>
        </SectionCard>

        <SectionCard
          title="Recruiter / Company"
          description="Employer connected with this job."
          action={
            <Link
              href={`/admin/users/recruiters/${job.recruiterId}`}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Recruiter →
            </Link>
          }
        >
          <div className="space-y-2 text-xs">
            <h3 className="text-sm font-bold text-gray-900">{job.company}</h3>
            <p className="flex items-center gap-2 text-gray-700">
              <UserCheck size={13} className="text-gray-400" /> {job.recruiterName}
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <Mail size={13} className="text-gray-400" /> {job.recruiterEmail}
            </p>
            <p className="flex items-center gap-2 text-green-600">
              <ShieldCheck size={13} /> Verified Company
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Publishing Status" description="Approval, expiry and visibility details.">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Current Status</span>
              <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-600">
                {job.status}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Featured</span>
              <span className="text-xs font-bold text-orange-600">{job.featured}</span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <span className="text-xs font-medium text-gray-600">Expiry Date</span>
              <span className="text-xs font-semibold text-gray-900">{job.expiry}</span>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Skills Required" description="Skills required for this job role.">
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-orange-50 px-3 py-1 text-[11px] font-semibold text-orange-600"
              >
                {skill}
              </span>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-gray-100 bg-gray-50 p-3">
            <h4 className="text-xs font-bold text-gray-900">Job Description</h4>
            <p className="mt-1.5 text-xs leading-5 text-gray-600">
              The candidate will manage kitchen preparation, food safety, menu
              execution, team coordination and daily kitchen operations as per
              hospitality industry standards.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Performance Summary" description="Hiring performance and conversion details.">
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold">
                <span className="text-gray-700">Application Conversion</span>
                <span className="text-orange-600">68%</span>
              </div>
              <div className="h-2 rounded-full bg-gray-100">
                <div className="h-2 rounded-full bg-orange-500" style={{ width: "68%" }} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-gray-100 p-3">
                <TrendingUp size={16} className="text-green-600" />
                <p className="mt-2 text-xs font-semibold text-gray-900">High Visibility</p>
                <p className="mt-1 text-[11px] text-gray-500">Search ranking is performing well.</p>
              </div>

              <div className="rounded-lg border border-gray-100 p-3">
                <Users size={16} className="text-orange-600" />
                <p className="mt-2 text-xs font-semibold text-gray-900">Good Candidate Fit</p>
                <p className="mt-1 text-[11px] text-gray-500">Most applicants match required skills.</p>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Applications For This Job"
        description="Candidate applications connected with this job listing."
        action={
          <Link
            href={`/admin/applications?job=${job.id}`}
            className="text-xs font-semibold text-orange-600 hover:text-orange-700"
          >
            View All Applications →
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
                {["Candidate", "Experience", "ATS Match", "Status", "Applied", "Action"].map((h) => (
                  <th key={h} className="px-3 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {applications.map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-orange-50/40">
                  <td className="px-3 py-3">
                    <Link
                      href={`/admin/users/candidates/${item.id}`}
                      className="text-xs font-semibold text-gray-900 hover:text-orange-600"
                    >
                      {item.candidate}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-700">{item.experience}</td>
                  <td className="px-3 py-3 text-xs font-semibold text-gray-900">{item.match}</td>
                  <td className="px-3 py-3">
                    <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-600">
                      {item.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-700">{item.applied}</td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/admin/applications/${item.id}`}
                      className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                    >
                      View Application
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Admin Notes" description="Internal job moderation and review notes.">
          <textarea
            rows={5}
            defaultValue={`${job.title} at ${job.company} is performing well. Monitor application quality, recruiter response time and any user reports.`}
            className="w-full rounded-lg border border-gray-200 p-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
        </SectionCard>

        <SectionCard title="Job Activity Timeline" description="Audit history for this job listing.">
          <div className="space-y-3">
            {timeline.map(([title, desc, time]) => (
              <div key={title} className="flex gap-3 rounded-lg border border-gray-100 p-3">
                <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                  <CheckCircle2 size={14} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-900">{title}</h4>
                  <p className="mt-1 text-xs text-gray-500">{desc}</p>
                  <p className="mt-1 text-[11px] font-medium text-gray-400">{time}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}