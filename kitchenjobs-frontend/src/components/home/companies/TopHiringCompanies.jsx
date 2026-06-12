import Link from "next/link";
import CompanyCard from "./CompanyCard";
import { TOP_COMPANIES } from "@/constants/companies";

export default function TopHiringCompanies() {
  return (
    <section className="relative overflow-hidden bg-[#F6FBFF] py-24">
      <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="body-font text-sm font-bold uppercase tracking-[0.2em] text-[#F97316]">
              Top Employers
            </p>

            <h2 className="mt-4 heading-font text-3xl font-bold leading-tight text-[#1F2937] md:text-5xl">
              Hospitality brands
              <span className="block text-[#F97316]">hiring right now</span>
            </h2>

            <p className="mt-5 max-w-2xl body-font text-sm leading-7 text-gray-500">
              Explore verified hotels, restaurants, cafes, bakeries and cloud
              kitchens actively hiring hospitality talent across India.
            </p>
          </div>

          <Link
            href="/companies"
            className="inline-flex w-fit items-center justify-center rounded-xl border border-orange-200 bg-white px-5 py-3 text-sm font-semibold text-[#F97316] shadow-sm transition hover:bg-orange-50"
          >
            View All Companies →
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TOP_COMPANIES.map((company) => (
            <CompanyCard key={company.id} company={company} />
          ))}
        </div>
      </div>
    </section>
  );
}