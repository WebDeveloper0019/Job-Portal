import Link from "next/link";
import {
  MapPin,
  BriefcaseBusiness,
  IndianRupee,
} from "lucide-react";

export default function JobCard({ job }) {
  return (
    <div
      className="
        bg-white

        border
        border-orange-100

        rounded-3xl

        p-6

        hover:border-orange-300
        hover:shadow-lg

        transition-all
      "
    >
      {job.featured && (
        <span
          className="
            inline-flex

            px-3
            py-1

            rounded-full

            bg-orange-100

            text-orange-700

            text-xs
            font-medium

            mb-4
          "
        >
          Featured
        </span>
      )}

      <h3
        className="
          font-heading

          text-xl
          font-semibold

          text-[#1F2937]
        "
      >
        {job.title}
      </h3>

      <p
        className="
          mt-1

          text-gray-600
        "
      >
        {job.company}
      </p>

      <div
        className="
          flex
          flex-wrap

          gap-5

          mt-4

          text-sm
          text-gray-500
        "
      >
        <span className="flex items-center gap-2">
          <MapPin size={16} />
          {job.location}
        </span>

        <span className="flex items-center gap-2">
          <BriefcaseBusiness size={16} />
          {job.type}
        </span>

        <span className="flex items-center gap-2">
          <IndianRupee size={16} />
          {job.salary}
        </span>
      </div>

      <div
        className="
          flex
          flex-wrap

          gap-2

          mt-5
        "
      >
        {job.skills.map((skill) => (
          <span
            key={skill}
            className="
              px-3
              py-1.5

              rounded-full

              bg-orange-50

              text-sm

              text-orange-700
            "
          >
            {skill}
          </span>
        ))}
      </div>

      <div
        className="
          flex
          items-center
          justify-between

          mt-6
        "
      >
        <span
          className="
            text-sm
            text-gray-500
          "
        >
          {job.posted}
        </span>

        <Link
          href={`/jobs/${job.id}`}
          className="
            text-[#F97316]

            font-semibold

            hover:underline
          "
        >
          Apply Now →
        </Link>
      </div>
    </div>
  );
}