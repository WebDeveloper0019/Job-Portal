import Link from "next/link";
import {
  BriefcaseBusiness,
  MapPin,
} from "lucide-react";

export default function CompanyCard({
  company,
}) {
  return (
    <Link
      href={`/companies/${company.slug}`}
      className="
        group

        bg-white

        border
        border-orange-100

        rounded-3xl

        p-6

        hover:border-orange-300
        hover:shadow-xl

        transition-all
        duration-300
      "
    >
      {/* Logo */}

      <div
        className="
          w-16
          h-16

          rounded-2xl

          bg-orange-50

          flex
          items-center
          justify-center

          text-[#F97316]

          text-2xl
          font-bold

          mb-5
        "
      >
        {company.logo}
      </div>

      {/* Company */}

      <h3
        className="
          font-heading

          text-xl
          font-semibold

          text-[#1F2937]
        "
      >
        {company.name}
      </h3>

      <p
        className="
          mt-2

          text-gray-500
        "
      >
        {company.industry}
      </p>

      <div
        className="
          mt-5

          space-y-3
        "
      >
        <div
          className="
            flex
            items-center
            gap-2

            text-sm
            text-gray-500
          "
        >
          <BriefcaseBusiness size={16} />
          {company.jobs} Open Jobs
        </div>

        <div
          className="
            flex
            items-center
            gap-2

            text-sm
            text-gray-500
          "
        >
          <MapPin size={16} />
          {company.location}
        </div>
      </div>

      <div
        className="
          mt-6

          text-[#F97316]

          font-semibold
        "
      >
        View Jobs →
      </div>
    </Link>
  );
}