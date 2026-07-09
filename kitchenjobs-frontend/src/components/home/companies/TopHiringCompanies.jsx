import Link from "next/link";
import CompanyCard from "./CompanyCard";
import { TOP_COMPANIES } from "@/constants/companies";
import { SectionHeader } from "@/components/ui/kitchen";

export default function TopHiringCompanies() {
  return (
    <section className="kj-section-soft">
      <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

      <div className="kj-container relative">
        <div className="mb-14">
          <SectionHeader
            eyebrow="Top Employers"
            title="Hospitality brands"
            accent="hiring right now"
            description="Explore verified hotels, restaurants, cafes, bakeries and cloud kitchens actively hiring hospitality talent across India."
            action={
              <Link href="/companies" className="kj-button-secondary w-fit px-5">
                View All Companies →
              </Link>
            }
          />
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
