import {
  BriefcaseBusiness,
  Bookmark,
  Eye,
  UserCheck,
} from "lucide-react";

const stats = [
  {
    title: "Applied Jobs",
    value: "0",
    icon: BriefcaseBusiness,
  },
  {
    title: "Saved Jobs",
    value: "0",
    icon: Bookmark,
  },
  {
    title: "Profile Views",
    value: "0",
    icon: Eye,
  },
  {
    title: "Profile Complete",
    value: "35%",
    icon: UserCheck,
  },
];

export default function CandidateDashboardPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-[24px] border border-orange-100 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold tracking-tight text-[#1F2937]">
          Dashboard Overview
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Track your job applications, saved jobs, and profile progress.
        </p>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-[22px] border border-orange-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(249,115,22,0.12)]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                  <Icon size={22} />
                </div>

                <span className="text-2xl font-bold text-[#1F2937]">
                  {item.value}
                </span>
              </div>

              <p className="mt-4 text-sm font-medium text-gray-500">
                {item.title}
              </p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-[24px] border border-orange-100 bg-white p-6 shadow-sm xl:col-span-2">
          <h3 className="text-lg font-bold text-[#1F2937]">
            Recent Applications
          </h3>

          <div className="mt-5 rounded-2xl border border-dashed border-orange-100 bg-[#FFFCFA] p-8 text-center">
            <p className="text-sm font-medium text-gray-600">
              You have not applied to any jobs yet.
            </p>

            <p className="mt-2 text-sm text-gray-400">
              Start applying and your applications will appear here.
            </p>
          </div>
        </div>

        <div className="rounded-[24px] border border-orange-100 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-[#1F2937]">
            Profile Completion
          </h3>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-gray-600">
                Progress
              </span>
              <span className="font-bold text-[#F97316]">
                35%
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-orange-50">
              <div className="h-full w-[35%] rounded-full bg-[#F97316]" />
            </div>

            <p className="mt-4 text-sm text-gray-500">
              Complete your profile to get better job recommendations.
            </p>

            <a
              href="/candidate/profile"
              className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-orange-50 text-sm font-semibold text-[#F97316] transition-all hover:bg-orange-100"
            >
              Complete Profile
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}