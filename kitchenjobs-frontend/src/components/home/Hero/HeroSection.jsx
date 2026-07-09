import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  ChefHat,
  MapPin,
  Search,
  UserRound,
} from "lucide-react";

const popularTags = ["Chef", "Cook", "Bakery", "Hotel", "Barista"];

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-orange-50 via-white to-white">
      <div className="kj-glow-orange right-0 top-0 h-[500px] w-[500px]" />

      <div className="kj-container relative py-14 md:py-20 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <div className="kj-eyebrow mb-6">
              <ChefHat size={16} />
              India&apos;s Hospitality Career Platform
            </div>

            <h1 className="kj-heading text-4xl leading-tight sm:text-5xl xl:text-6xl">
              Find Your Dream <span className="kj-accent">Hospitality Job</span>
            </h1>

            <p className="kj-body mt-6 max-w-xl text-lg">
              Discover chef, cook, bakery, hotel, restaurant and cafe jobs from
              leading hospitality brands across India.
            </p>

            <div className="kj-card mt-8 bg-white/80 p-4 shadow-xl backdrop-blur-xl">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="relative">
                  <span className="sr-only">Job title or skill</span>
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    placeholder="Job title or skill"
                    className="kj-input pl-11"
                  />
                </label>

                <label className="relative">
                  <span className="sr-only">Location</span>
                  <MapPin
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    className="kj-input pl-11"
                  />
                </label>

                <button type="button" className="kj-button-primary h-14">
                  Search Jobs
                </button>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-8">
              <Stat value="50K+" label="Jobs Listed" />
              <Stat value="2K+" label="Employers" />
              <Stat value="100+" label="Cities" />
            </div>

            <div className="mt-8">
              <p className="body-font mb-3 text-sm text-gray-500">
                Popular Searches
              </p>

              <div className="flex flex-wrap gap-3">
                {popularTags.map((tag) => (
                  <span
                    key={tag}
                    className="body-font rounded-full border bg-white px-4 py-2 text-sm transition hover:border-orange-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/register" className="kj-button-primary">
                <UserRound size={17} />
                Register as Candidate
              </Link>

              <Link href="/recruiter" className="kj-button-secondary">
                <Building2 size={17} />
                Hire Talent
              </Link>
            </div>
          </div>

          <div className="relative flex justify-center">
            <Image
              src="/images/hero-chef.png"
              alt="KitchenJobs hospitality professional"
              width={1200}
              height={1400}
              priority
              sizes="(max-width: 640px) 92vw, (max-width: 1024px) 55vw, 650px"
              className="h-auto w-full max-w-[650px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }) {
  return (
    <div>
      <p className="kj-heading text-2xl">{value}</p>
      <p className="body-font text-gray-500">{label}</p>
    </div>
  );
}
