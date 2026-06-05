import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  FileText,
  MapPin,
  Search,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";

const recommendedJobs = [
  {
    title: "Commis Chef",
    company: "The Grand Kitchen",
    location: "Delhi",
    rating: "4.1",
    logo: "/images/dashboard/company-logo-1.png",
  },
  {
    title: "Sous Chef",
    company: "Urban Spice Hotels",
    location: "Gurugram",
    rating: "4.0",
    logo: "/images/dashboard/company-logo-2.png",
  },
  {
    title: "Bakery Assistant",
    company: "Fresh Oven Cafe",
    location: "Noida",
    rating: "3.8",
    logo: "/images/dashboard/company-logo-3.png",
  },
];

const topCompanies = [
  {
    name: "Taj Hotels",
    rating: "4.2",
    reviews: "8.5k+ reviews",
    logo: "/images/dashboard/company-logo-1.png",
  },
  {
    name: "Oberoi Group",
    rating: "4.3",
    reviews: "6.2k+ reviews",
    logo: "/images/dashboard/company-logo-2.png",
  },
  {
    name: "Barbeque Nation",
    rating: "4.0",
    reviews: "4.8k+ reviews",
    logo: "/images/dashboard/company-logo-3.png",
  },
];

const blogs = [
  {
    title: "How to prepare for a chef interview",
    image: "/images/dashboard/interview.jpg",
  },
  {
    title: "Resume tips for hospitality jobs",
    image: "/images/dashboard/resume-tips.jpg",
  },
  {
    title: "Skills every kitchen candidate needs",
    image: "/images/dashboard/career-guide.jpg",
  },
];

export default function CandidateDashboardPage() {
  return (
    <div className="space-y-8 mt-8">
      {/* Welcome Section */}
   <section className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white px-8 lg:px-12 py-10 shadow-sm min-h-[520px]">
  {/* Background Glow */}
  <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-orange-100/60 blur-3xl" />
  <div className="absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-orange-50 blur-3xl" />

  <div className="relative z-10 grid items-center gap-12 lg:grid-cols-2">
    
    {/* Left Content */}
    <div className="max-w-xl">
      <span className="inline-flex body-font items-center rounded-full bg-orange-50 px-4 py-1.5 text-sm font-semibold text-[#F97316]">
        Welcome Back 👋
      </span>

      <h1 className="mt-5 heading-font text-4xl lg:text-5xl font-bold leading-tight text-[#1F2937]">
        Find Your Next
        <span className="block text-[#F97316]">
          Kitchen Job
        </span>
      </h1>

      <p className="mt-4 mb-4 text-[15px] body-font leading-7 text-gray-500">
        Discover hospitality jobs, internships, and top companies
        that match your skills and career goals.
      </p>

      {/* Search */}
      <div className="mt-7 body-font flex items-center rounded-2xl border border-orange-100 bg-white px-5 py-4 shadow-sm">
        <Search
          size={20}
          className="mr-3 shrink-0   text-gray-400"
        />

        <input
          type="text"
          placeholder="Search chef, hotel, restaurant jobs..."
          className="w-full bg-transparent text-sm text-gray-700 outline-none"
        />

        <Link
          href="/jobs"
          className="hidden sm:inline-flex rounded-xl bg-[#F97316] px-6 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
        >
          Search
        </Link>
      </div>

      {/* Buttons */}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/candidate/profile"
          className="inline-flex items-center gap-2 rounded-xl bg-[#F97316] px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600"
        >
          <UserRound size={17} />
          Complete Profile
        </Link>

        <Link
          href="/jobs"
          className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] hover:bg-orange-50"
        >
          <BriefcaseBusiness size={17} />
          Browse Jobs
        </Link>
      </div>
    </div>

    {/* Right Illustration */}
    <div className="hidden lg:flex justify-center">
      <Image
        src="/images/dashboard/job-search-illustration.png"
        alt="Kitchen Jobs"
        width={420}
        height={420}
        priority
        className="h-auto w-full max-w-[420px] object-contain"
      />
    </div>
  </div>
</section>

     

      
    </div>
  );
}