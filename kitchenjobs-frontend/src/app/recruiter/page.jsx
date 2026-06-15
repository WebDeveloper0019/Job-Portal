

import Link from "next/link";
import {
 
  BriefcaseBusiness,
  CalendarCheck,
  FileSearch,
  Hotel,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UsersRound, ChevronLeft, ChevronRight
} from "lucide-react";

import SectionHeading from "@/components/recruiters/SectionHeading";
import FeatureCard from "@/components/recruiters/FeatureCard";
import StatCard from "@/components/recruiters/StatCard";
import TestimonialCard from "@/components/recruiters/TestimonialCard";
import FaqItem from "@/components/recruiters/FaqItem";
import TestimonialSlider from "@/components/recruiters/TestimonialSlider";
const solutions = [
  {
    title: "Post Jobs in Minutes",
    text: "Publish chef, hotel, restaurant and kitchen jobs quickly.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Verified Candidates",
    text: "Find hospitality candidates with profile, resume and skills.",
    icon: ShieldCheck,
  },
  {
    title: "Smart Matching",
    text: "Match candidates by role, location, salary and experience.",
    icon: Sparkles,
  },
  {
    title: "Resume Shortlisting",
    text: "Review resumes and shortlist qualified candidates faster.",
    icon: FileSearch,
  },
  {
    title: "Interview Scheduling",
    text: "Plan interviews and track candidate progress in one place.",
    icon: CalendarCheck,
  },
  {
    title: "Hiring Pipeline",
    text: "Manage applied, shortlisted, interview and hired candidates.",
    icon: UsersRound,
  },
];




// Hero: recruiter hiring dashboard illustration
// Who Hires: hotel/restaurant employer illustration
// How It Works: hiring pipeline illustration
// Impact: growth analytics illustration
// Final CTA: subtle background illustration

const categories = [
  "Hotels",
  "Restaurants",
  "Cloud Kitchens",
  "Cafes",
  "Bakeries",
  "Catering",
  "Resorts",
  "Cruise Hospitality",
];

const testimonials = [
  {
    quote:
      "Before KitchenJobs, we relied heavily on recruitment agencies and referrals to fill kitchen positions. Within just two weeks of posting our openings, we hired 12 qualified chefs across multiple properties. The quality of candidates and speed of hiring exceeded our expectations.",
    name: "Anita Mehra",
    role: "HR Manager",
    company: "Premium Hotels",
    image: "/images/user/user-01.jpg",
  },

  {
    quote:
      "Finding experienced chefs was always a challenge for our restaurant group. KitchenJobs gave us direct access to hospitality professionals who were actively looking for opportunities. We reduced our hiring costs significantly while improving candidate quality.",
    name: "Rohit Kapoor",
    role: "Restaurant Owner",
    company: "Spice Route",
    image: "/images/user/user-02.jpg",
  },

  {
    quote:
      "As a growing cloud kitchen brand, we needed kitchen staff across multiple cities. KitchenJobs helped us build a pipeline of qualified candidates and shorten our hiring cycle by almost 40%. We now use it as our primary hiring platform.",
    name: "Mehul Arora",
    role: "Cloud Kitchen Founder",
    company: "CloudEats",
    image: "/images/user/user-03.jpg",
  },

  {
    quote:
      "We were able to hire eight trained chefs and three kitchen supervisors within a month. The platform is easy to use, the candidate profiles are detailed, and the applicants are highly relevant to the hospitality industry.",
    name: "Priya Malhotra",
    role: "Talent Acquisition Lead",
    company: "Taj Hotels",
    image: "/images/user/user-04.jpg",
  },

  {
    quote:
      "KitchenJobs has become an important part of our recruitment strategy. We spend less time screening irrelevant applications and more time engaging with qualified hospitality professionals. The return on investment has been excellent.",
    name: "Vikas Sharma",
    role: "Operations Director",
    company: "Urban Dine Group",
    image: "/images/user/user-05.jpg",
  },

  {
    quote:
      "Hiring pastry chefs and bakery specialists used to be one of our biggest challenges. Through KitchenJobs we connected with experienced candidates who matched our exact requirements. It has completely changed how we recruit talent.",
    name: "Neha Verma",
    role: "Bakery Owner",
    company: "Sweet Crumbs",
    image: "/images/user/user-06.jpg",
  },

  {
    quote:
      "After switching to KitchenJobs, our recruitment team saw immediate results. The platform helped us attract better hospitality talent, streamline communication with applicants, and reduce overall hiring time by nearly 40 percent.",
    name: "Arjun Khanna",
    role: "Recruitment Manager",
    company: "Oberoi Group",
    image: "/images/user/user-07.jpg",
  },

  {
    quote:
      "We receive a consistent flow of qualified candidates every week. Whether we are hiring restaurant managers, chefs, or front-office staff, KitchenJobs delivers applicants who are genuinely interested in hospitality careers.",
    name: "Sanjay Bhatia",
    role: "HR Head",
    company: "Royal Hospitality",
    image: "/images/user/user-08.jpg",
  },

  {
    quote:
      "The platform is intuitive, focused, and designed specifically for hospitality hiring. Unlike generic job portals, KitchenJobs connects us with professionals who understand the industry's demands and culture.",
    name: "Karan Gupta",
    role: "Founder",
    company: "Brew House Cafes",
    image: "/images/user/user-09.jpg",
  },

  {
    quote:
      "From kitchen helpers to executive chefs, we have successfully hired talent across every level of our organization. The ability to reach hospitality professionals from different cities has made expansion much easier for us.",
    name: "Simran Kaur",
    role: "Talent Partner",
    company: "FoodWorks Hospitality",
    image: "/images/user/user-10.jpg",
  },
];

const faqs = [
  {
    question: "How do I post a job?",
    answer:
      "Create a recruiter account, complete your company profile and publish your hospitality jobs in minutes.",
  },
  {
    question: "Can I hire chefs and hotel staff?",
    answer:
      "Yes. KitchenJobs is built specifically for hospitality recruitment.",
  },
];
export default function RecruitersLandingPage() {
  return (
   <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#F6FBFF]">
        <div className="absolute -right-24 top-20 h-72 w-72 rounded-full bg-orange-100/80 blur-3xl" />
        <div className="absolute left-10 top-40 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_520px] lg:px-8 lg:py-20">
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#F97316] shadow-sm">
              <Sparkles size={16} />
              Hospitality Hiring Made Simple
            </span>

            <h2 className="mt-6 heading-font text-4xl font-bold leading-tight text-[#1F2937] sm:text-5xl lg:text-6xl">
              Hire hospitality talent faster.
              <span className="block text-[#F97316]">Find the right staff.</span>
            </h2>

            <p className="mt-6 max-w-2xl text-base leading-8 text-gray-600">
              Connect with chefs, cooks, bakers, stewards, hotel staff,
              restaurant managers and hospitality interns across India.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/recruiter/post-job"
                className="inline-flex h-13 items-center justify-center rounded-xl bg-[#F97316] px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
              >
                Post a Job Free
              </Link>

              <Link
                href="/contact"
                className="inline-flex h-13 items-center justify-center rounded-xl border border-orange-200 bg-white px-7 py-4 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
              >
                Talk to Hiring Expert
              </Link>
            </div>

            <div className="mt-10 grid max-w-xl grid-cols-3 gap-4">
              {[
                ["50K+", "Candidates"],
                ["5K+", "Companies"],
                ["25K+", "Jobs Posted"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm"
                >
                  <p className="text-2xl font-bold text-[#F97316]">{value}</p>
                  <p className="mt-1 text-sm font-medium text-gray-500">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Mockup */}
          <div className="relative z-10 hidden lg:block">
            <div className="rounded-[34px] border border-orange-100 bg-white p-5 shadow-[0_30px_100px_rgba(15,23,42,0.12)]">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-400">
                    Hiring for
                  </p>
                  <h3 className="heading-font text-xl font-bold text-[#1F2937]">
                    Sous Chef
                  </h3>
                </div>

                <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-600">
                  98% Match
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  ["47", "Applications"],
                  ["18", "Shortlisted"],
                  ["6", "Interviews"],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-2xl bg-[#F6FBFF] p-4 text-center"
                  >
                    <p className="text-xl font-bold text-[#1F2937]">{value}</p>
                    <p className="mt-1 text-xs text-gray-500">{label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-3">
                {[
                  ["Rahul Sharma", "2 yrs exp • Delhi", "96%"],
                  ["Aman Verma", "4 yrs exp • Noida", "92%"],
                  ["Karan Singh", "3 yrs exp • Gurugram", "89%"],
                  ["Mohit Arora", "1 yr exp • Delhi", "84%"],
                ].map(([name, meta, match]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F97316]">
                        <UserCheck size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#1F2937]">
                          {name}
                        </p>
                        <p className="text-xs text-gray-500">{meta}</p>
                      </div>
                    </div>

                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-600">
                      {match}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

     {/* Solutions */}
<section
  id="solutions"
  className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
>
  <SectionHeading
    label="Our Solutions"
    title="Everything you need to hire hospitality staff"
    text="From posting roles to shortlisting candidates, KitchenJobs gives recruiters a focused hiring platform for the hospitality industry."
  />

  <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
    {solutions.map((item) => (
      <FeatureCard
        key={item.title}
        title={item.title}
        text={item.text}
        icon={item.icon}
      />
    ))}
  </div>
</section>
{/* Who Hires With KitchenJobs */}
<section className="py-20 bg-white">
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="text-center mb-14">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#F97316]">
        Trusted By Hospitality Businesses
      </p>

      <h2 className="mt-4 heading-font text-4xl font-bold text-[#1F2937]">
        Built for every hospitality employer
      </h2>

      <p className="mx-auto mt-4 max-w-2xl text-gray-500">
        Whether you're hiring one chef or building teams across multiple locations,
        KitchenJobs helps hospitality businesses find the right talent faster.
      </p>
    </div>

    <div className="grid gap-6 lg:grid-cols-3">
      {/* Large Card */}
      <div className="rounded-[32px] border border-orange-100 bg-gradient-to-br from-[#F97316] to-[#EA580C] p-8 text-white lg:row-span-2">
        <h3 className="heading-font text-2xl font-bold">
          Hotels & Resorts
        </h3>

        <p className="mt-4 text-orange-50 leading-7">
          Hire chefs, kitchen staff, restaurant managers, stewards,
          housekeeping teams and hospitality professionals across properties.
        </p>

        <div className="mt-8 text-5xl font-bold">
          5,000+
        </div>

        <p className="mt-2 text-orange-100">
          hospitality roles filled
        </p>
      </div>

      <div className="rounded-[30px] border border-orange-100 bg-white p-7 shadow-sm">
        <h3 className="heading-font text-xl font-bold text-[#1F2937]">
          Restaurants
        </h3>

        <p className="mt-3 text-gray-500 leading-7">
          Hire chefs, cooks, captains, restaurant managers and service staff.
        </p>
      </div>

      <div className="rounded-[30px] border border-orange-100 bg-white p-7 shadow-sm">
        <h3 className="heading-font text-xl font-bold text-[#1F2937]">
          Cloud Kitchens
        </h3>

        <p className="mt-3 text-gray-500 leading-7">
          Build kitchen teams quickly across multiple locations.
        </p>
      </div>

      <div className="rounded-[30px] border border-orange-100 bg-white p-7 shadow-sm">
        <h3 className="heading-font text-xl font-bold text-[#1F2937]">
          Cafés & Bakeries
        </h3>

        <p className="mt-3 text-gray-500 leading-7">
          Find baristas, bakers, pastry chefs and service staff.
        </p>
      </div>

      <div className="rounded-[30px] border border-orange-100 bg-white p-7 shadow-sm">
        <h3 className="heading-font text-xl font-bold text-[#1F2937]">
          Catering & Events
        </h3>

        <p className="mt-3 text-gray-500 leading-7">
          Source temporary and full-time hospitality professionals.
        </p>
      </div>
    </div>
  </div>
</section>

{/* How It Works */}
<section
  id="how-it-works"
  className="relative overflow-hidden bg-[#F6FBFF] py-20"
>
  <div className="absolute -left-24 top-20  rounded-full bg-orange-100/70 blur-3xl" />
  <div className="absolute -right-24 bottom-10 rounded-full bg-blue-100/60 blur-3xl" />

  <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="mb-12 grid gap-8 lg:grid-cols-[420px_1fr] lg:items-end">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#F97316]">
          How It Works
        </p>

        <h2 className="mt-4 heading-font text-3xl font-bold leading-tight text-[#1F2937] ">
          From job post to hire,
          <span className="block text-[#F97316]">
            everything in one flow.
          </span>
        </h2>
      </div>

      <p className="max-w-2xl text-sm leading-7 text-gray-500 lg:ml-auto">
        KitchenJobs helps recruiters manage the complete hiring journey —
        from publishing hospitality jobs to shortlisting candidates and
        scheduling interviews.
      </p>
    </div>

    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      {/* Left Timeline */}
      <div className="rounded-[34px] border border-orange-100 bg-white p-6 shadow-sm lg:p-8">
        <div className="space-y-6">
          {[
            {
              number: "01",
              title: "Create your company profile",
              text: "Add company details, logo, hiring locations and build trust with candidates.",
            },
            {
              number: "02",
              title: "Post hospitality jobs",
              text: "Publish chef, cook, hotel, cafe, restaurant and bakery roles within minutes.",
            },
            {
              number: "03",
              title: "Receive relevant applications",
              text: "Get applications from candidates who match your role, location and experience needs.",
            },
            {
              number: "04",
              title: "Shortlist and review resumes",
              text: "Compare profiles, experience, skills and resumes before moving candidates forward.",
            },
            {
              number: "05",
              title: "Schedule interviews and hire",
              text: "Manage interview status and complete hiring faster from one recruiter dashboard.",
            },
          ].map((step, index, arr) => (
            <div key={step.number} className="relative flex gap-5">
              {/* Timeline Line */}
              {index !== arr.length - 1 && (
                <div className="absolute left-6 top-14 h-full w-px bg-orange-100" />
              )}

              <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-sm font-bold text-white shadow-lg shadow-orange-200">
                {step.number}
              </div>

              <div className="rounded-[24px] border border-orange-100 bg-[#FFFCFA] p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_18px_45px_rgba(249,115,22,0.10)]">
                <h3 className="heading-font text-lg font-bold text-[#1F2937]">
                  {step.title}
                </h3>

                <p className="mt-2 text-sm leading-7 text-gray-500">
                  {step.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Mockup */}
      <div className="rounded-[34px] border border-orange-100 bg-white p-6 shadow-[0_25px_70px_rgba(15,23,42,0.08)] lg:p-7">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#F97316]">
              Hiring Pipeline
            </p>
            <h3 className="mt-1 heading-font text-xl font-bold text-[#1F2937]">
              Sous Chef Role
            </h3>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-600">
            Active
          </span>
        </div>

        <div className="space-y-4">
          {[
            ["47", "Applications", "bg-orange-50 text-[#F97316]"],
            ["18", "Shortlisted", "bg-blue-50 text-blue-600"],
            ["06", "Interviews", "bg-emerald-50 text-emerald-600"],
            ["02", "Hired", "bg-purple-50 text-purple-600"],
          ].map(([value, label, color]) => (
            <div
              key={label}
              className="flex items-center justify-between rounded-2xl border border-orange-100 bg-[#FFFCFA] p-4"
            >
              <div>
                <p className="text-sm font-semibold text-gray-500">
                  {label}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Updated today
                </p>
              </div>

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-bold ${color}`}
              >
                {value}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl bg-gradient-to-br from-orange-50 to-white p-5">
          <p className="text-sm font-bold text-[#1F2937]">
            Recruiter benefit
          </p>

          <p className="mt-2 text-sm leading-7 text-gray-500">
            Track every applicant in one place and move candidates through
            the hiring process without losing follow-ups.
          </p>
        </div>
      </div>
    </div>
  </div>
</section>
    {/* Impact Stats */}
<section className="relative overflow-hidden bg-white py-20">
  <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
  <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

  <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="grid gap-8 lg:grid-cols-[420px_1fr] lg:items-center">
      {/* Left Content */}
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#F97316]">
          Platform Impact
        </p>

        <h2 className="mt-4 heading-font text-3xl font-bold leading-tight text-[#1F2937] lg:text-5xl">
          Built for serious
          <span className="block text-[#F97316]">
            hospitality hiring.
          </span>
        </h2>

        <p className="mt-5 text-sm leading-7 text-gray-500">
          KitchenJobs helps hospitality businesses reach relevant candidates,
          reduce hiring time and build stronger kitchen and service teams.
        </p>

        <div className="mt-8 rounded-[28px] border border-orange-100 bg-[#FFFCFA] p-5">
          <p className="text-sm font-bold text-[#1F2937]">
            Why recruiters choose us
          </p>

          <p className="mt-2 text-sm leading-7 text-gray-500">
            Unlike generic job portals, KitchenJobs focuses only on hospitality
            talent — chefs, cooks, bakers, baristas, stewards and hotel staff.
          </p>
        </div>
      </div>

      {/* Right Stats */}
      <div className="grid gap-5 sm:grid-cols-2">
        {[
          {
            value: "50K+",
            label: "Hospitality Professionals",
            text: "Candidates across chef, hotel, restaurant and kitchen roles.",
          },
          {
            value: "5K+",
            label: "Hiring Companies",
            text: "Hotels, restaurants, cafés, bakeries and cloud kitchens.",
          },
          {
            value: "25K+",
            label: "Jobs Posted",
            text: "Hospitality roles published across multiple Indian cities.",
          },
          {
            value: "15K+",
            label: "Successful Hires",
            text: "Candidates connected with verified hospitality employers.",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="group rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-[0_22px_60px_rgba(249,115,22,0.14)]"
          >
            <p className="heading-font text-4xl font-bold text-[#F97316]">
              {item.value}
            </p>

            <h3 className="mt-3 heading-font text-lg font-bold text-[#1F2937]">
              {item.label}
            </h3>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              {item.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  </div>
</section>

    <TestimonialSlider testimonials={testimonials} />

      {/* FAQ */}
      <section id="faq" className="bg-[#F6FBFF] py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="text-sm font-bold uppercase tracking-wide text-[#F97316]">
              FAQs
            </p>
            <h2 className="mt-3 heading-font text-3xl font-bold text-[#1F2937]">
              Questions before you start hiring?
            </h2>
          </div>

          <div className="overflow-hidden rounded-[30px] border border-orange-100 bg-white shadow-sm">
         {faqs.map((faq, index) => (
  <FaqItem
    key={faq.question}
    question={faq.question}
    answer={faq.answer}
    bordered={index !== faqs.length - 1}
  />
))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[34px] bg-gradient-to-br from-[#F97316] to-[#EA580C] p-8 text-white shadow-2xl shadow-orange-200 lg:p-12">
          <div className="max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-wide text-orange-100">
              Start Hiring Today
            </p>

            <h2 className="mt-3 heading-font text-3xl font-bold lg:text-4xl">
              Ready to hire better hospitality talent?
            </h2>

            <p className="mt-4 text-sm leading-7 text-orange-50">
              Post your first job and connect with skilled chefs, cooks,
              bakers, hotel staff and restaurant professionals.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/recruiter/post-job"
                className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#F97316]"
              >
                Post Job Free
              </Link>

              <Link
                href="/contact"
                className="rounded-xl border border-white/40 px-6 py-3 text-sm font-bold text-white"
              >
                Book Demo
              </Link>
            </div>
          </div>
        </div>
      </section>

   </div>
  );
}