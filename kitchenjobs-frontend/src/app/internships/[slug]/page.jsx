import Image from "next/image";
import Link from "next/link";
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Clock3,
  Globe2,
  MapPin,
  Share2,
  LinkIcon ,
  Wallet,
} from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa";

const internship = {
  title: "Kitchen Intern",
  company: "Taj Hotels",
  location: "Delhi",
  stipend: "₹10k/month",
  duration: "3 Months",
  type: "Internship",
  posted: "2 days ago",
  openings: "6 Openings",
  
  
  logo: "/images/dashboard/company-logo1.svg",
  skills: ["Food Preparation", "Kitchen Hygiene", "Basic Cooking", "Teamwork"],
  socialLinks: [
  {
    name: "Website",
    href: "#",
    icon: Globe2,
  },
  {
    name: "LinkedIn",
    href: "#",
    icon: FaLinkedinIn,
  },
  {
    name: "Instagram",
    href: "#",
    icon: FaInstagram,
  },
  {
    name: "Facebook",
    href: "#",
    icon: FaFacebookF,
  },
  {
    name: "Twitter",
    href: "#",
    icon: LinkIcon ,
  },
],
};

export default function InternshipDetailsPage() {
  return (
    <main className="min-h-screen bg-[#F6FBFF]">
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Header */}
            <section className="rounded-[32px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-orange-100 bg-orange-50">
                    <Image
                      src={internship.logo}
                      alt={internship.company}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>

                  <div>
                    <h1 className="heading-font text-3xl font-bold text-[#1F2937]">
                      {internship.title}
                    </h1>

                    <p className="mt-2 text-sm font-semibold text-gray-600">
                      {internship.company}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={15} />
                        {internship.location}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={15} />
                        {internship.duration}
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={15} />
                        {internship.posted}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] hover:bg-orange-50">
                    <Bookmark size={18} />
                  </button>

                  <button className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#F97316] hover:bg-orange-50">
                    <Share2 size={18} />
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <InfoCard icon={Wallet} label="Stipend" value={internship.stipend} />
                <InfoCard icon={CalendarDays} label="Duration" value={internship.duration} />
                <InfoCard icon={Building2} label="Openings" value={internship.openings} />
              </div>
            </section>

            {/* Internship Description */}
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Internship Description
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-500">
                We are looking for motivated hospitality students and freshers
                who want hands-on kitchen training in a professional hotel
                environment. This internship will help you learn food
                preparation, hygiene standards, kitchen workflow and service
                coordination.
              </p>

              <div className="mt-6 space-y-3">
                {[
                  "Assist chefs with daily preparation and kitchen setup.",
                  "Learn hygiene, safety and food handling standards.",
                  "Support basic cooking, plating and ingredient handling.",
                  "Work with kitchen teams during service operations.",
                ].map((item) => (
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

            {/* Learning Outcomes */}
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                What You Will Learn
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {[
                  "Kitchen operations",
                  "Food safety standards",
                  "Professional discipline",
                  "Basic menu preparation",
                ].map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4 text-sm font-semibold text-[#1F2937]"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </section>

            {/* Skills */}
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h2 className="heading-font text-xl font-bold text-[#1F2937]">
                Required Skills
              </h2>

              <div className="mt-5 flex flex-wrap gap-3">
                {internship.skills.map((skill) => (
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
                Taj Hotels is one of India’s leading hospitality brands, known
                for luxury service, premium dining experiences and structured
                learning opportunities for hospitality students and freshers.
              </p>
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-28 lg:h-fit">
            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <Link
                href="/candidate/applications"
                className="flex h-12 items-center justify-center rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 hover:bg-orange-600"
              >
                Apply Now
              </Link>

              <button className="mt-3 flex h-12 w-full items-center justify-center rounded-xl border border-orange-200 bg-white text-sm font-semibold text-[#F97316] hover:bg-orange-50">
                Save Internship
              </button>

              <p className="mt-4 text-center text-xs text-gray-400">
                Apply safely through KitchenJobs
              </p>
            </section>

           <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
  <h3 className="heading-font text-lg font-bold text-[#1F2937]">
    Company Social Media
  </h3>

  <p className="mt-2 text-sm leading-6 text-gray-500">
    Follow {internship.company} for hiring updates, company culture and career opportunities.
  </p>

  <div className="mt-5 grid grid-cols-2 gap-3">
    {internship.socialLinks.map((item) => {
      const Icon = item.icon || LinkIcon;

      return (
        <Link
          key={item.name}
          href={item.href}
          className="flex items-center gap-2 rounded-2xl border border-orange-100 bg-[#FFFCFA] px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-orange-50 hover:text-[#F97316]"
        >
          <Icon size={17} className="text-[#F97316]" />
          {item.name}
        </Link>
      );
    })}
  </div>
</section>

            <section className="rounded-[30px] border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-white p-6 shadow-sm">
              <GraduationCap size={24} className="text-[#F97316]" />

              <h3 className="mt-4 heading-font text-lg font-bold text-[#1F2937]">
                Certificate Included
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Selected interns may receive an internship completion
                certificate after successful training.
              </p>
            </section>

            <section className="rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm">
              <h3 className="heading-font text-lg font-bold text-[#1F2937]">
                Internship Type
              </h3>

              <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-gray-600">
                <BriefcaseBusiness size={17} className="text-[#F97316]" />
                On-site hospitality training
              </div>
            </section>
          </aside>
        </div>
      </section>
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
