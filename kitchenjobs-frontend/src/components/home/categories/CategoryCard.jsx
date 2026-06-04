import Link from "next/link";

export default function CategoryCard({
  title,
  jobs,
  href,
  Icon,
}) {
  return (
    <Link
      href={href}
      className="
        group

        relative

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
      <div
        className="
          w-14
          h-14

          rounded-2xl

          bg-orange-50

          text-[#F97316]

          flex
          items-center
          justify-center

          mb-5

          group-hover:bg-[#F97316]
          group-hover:text-white

          transition-all
        "
      >
        <Icon size={28} />
      </div>

      <h3
        className="
          font-heading
          heading-font

          text-xl
          font-semibold

          text-[#1F2937]
        "
      >
        {title}
      </h3>

      <p
        className="
          font-body
          body-font
          text-gray-500

          mt-2
        "
      >
        {jobs}
      </p>
    </Link>
  );
}