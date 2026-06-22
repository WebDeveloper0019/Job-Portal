import Image from "next/image";

const STORIES = [
  {
    name: "Rahul Sharma",
    role: "Executive Chef",
    company: "Taj Hotels",
    image: "/images/stories/rahul.webp",
    story:
      "KitchenJobs helped me discover opportunities that perfectly matched my experience. Within two weeks, I secured a role with Taj Hotels.",
  },

  {
    name: "Priya Verma",
    role: "Pastry Chef",
    company: "Theobroma",
    image: "/images/stories/priya.webp",
    story:
      "I was looking for bakery-focused opportunities. KitchenJobs connected me with employers who valued my skills and passion.",
  },

  {
    name: "Arjun Mehta",
    role: "Restaurant Manager",
    company: "Marriott",
    image: "/images/stories/arjun.webp",
    story:
      "The platform made it easy to apply and connect with hospitality recruiters. The process was smooth and professional.",
  },
];

export default function SuccessStories() {
  return (
    <section
      className="
        py-24

        bg-orange-50/30
      "
    >
      <div
        className="
          max-w-7xl
          mx-auto

          px-4
          sm:px-6
          lg:px-8
        "
      >
        {/* Header */}

        <div
          className="
            text-center

            max-w-3xl
            mx-auto

            mb-14
          "
        >
          <span
            className="
              inline-flex

              px-4
              py-2

              rounded-full

              bg-orange-100

              text-orange-700

              text-sm
              font-medium
            "
          >
            Success Stories
          </span>

          <h2
            className="
              mt-5

              font-heading

              text-4xl
              lg:text-5xl

              font-bold

              text-[#1F2937]
            "
          >
            Hospitality Careers
            That Took Off
          </h2>

          <p
            className="
              mt-5

              text-lg

              text-gray-600

              leading-8
            "
          >
            See how hospitality professionals
            found exciting opportunities and
            advanced their careers with
            KitchenJobs.
          </p>
        </div>

        {/* Stories */}

        <div
          className="
            grid

            md:grid-cols-2
            xl:grid-cols-3

            gap-6
          "
        >
          {STORIES.map((story) => (
            <div
              key={story.name}
              className="
                bg-white

                rounded-[32px]

                p-8

                border
                border-orange-100

                hover:shadow-xl

                transition-all
              "
            >
              <div
                className="
                  flex
                  items-center

                  gap-4

                  mb-6
                "
              >
                <Image
                  src={story.image}
                  alt={story.name}
                  width={70}
                  height={70}
                  className="
                    rounded-2xl

                    object-cover
                  "
                />

                <div>
                  <h3
                    className="
                      font-heading

                      text-lg
                      font-semibold

                      text-[#1F2937]
                    "
                  >
                    {story.name}
                  </h3>

                  <p className="text-gray-500">
                    {story.role}
                  </p>

                  <p
                    className="
                      text-[#F97316]

                      text-sm

                      font-medium
                    "
                  >
                    {story.company}
                  </p>
                </div>
              </div>

              <p
                className="
                  text-gray-600

                  leading-8
                "
              >
                &ldquo;{story.story}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
