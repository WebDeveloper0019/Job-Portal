import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

const FEATURES = [
  {
    icon: BriefcaseBusiness,
    title: "Hospitality Focused",
    description:
      "Chef, cook, bakery, restaurant and hotel jobs in one place.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Employers",
    description:
      "Apply to trusted hospitality brands with confidence.",
  },
];

const BENEFITS = [
  "Create a professional hospitality profile",
  "Apply to verified jobs faster",
  "Easy applications without repeated forms",
  "Get discovered by hotels and restaurants",
];

export default function WhyKitchenJobs() {
  return (
    <section className="relative overflow-hidden bg-white py-24">
      <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-16 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left Illustration */}
          <div className="relative">
            <div className="absolute inset-6 rounded-[40px] bg-orange-100/50 blur-3xl" />

            <div className="relative overflow-hidden rounded-[36px] border border-orange-100 bg-[#F6FBFF] p-4 shadow-[0_25px_80px_rgba(15,23,42,0.10)]">
              <Image
                src="/images/why-kitchenjobs.png"
                alt="KitchenJobs hospitality career illustration"
                width={1200}
                height={900}
                sizes="(max-width: 1024px) 92vw, 560px"
                className="mx-auto h-auto w-full max-w-[720px] rounded-[28px] object-contain"
                loading="lazy"
              />
            </div>
          </div>

          {/* Right Content */}
          <div className="max-w-xl">
            <span className="inline-flex rounded-full bg-orange-50 px-4 py-2 text-sm font-bold text-[#F97316]">
              Why KitchenJobs
            </span>

            <h2 className="mt-6 heading-font text-3xl font-bold leading-tight text-[#1F2937] ">
              Build your hospitality career
              <span className="block text-[#F97316]">
                with the right employers.
              </span>
            </h2>

            <p className="mt-5 body-font text-base leading-8 text-gray-600">
              KitchenJobs helps chefs, cooks, bakers and hotel professionals
              create better profiles, apply faster and connect with verified
              hospitality employers across India.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="rounded-[24px] border border-orange-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(249,115,22,0.10)]"
                  >
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]">
                      <Icon size={21} />
                    </div>

                    <h3 className="heading-font text-base font-bold text-[#1F2937]">
                      {item.title}
                    </h3>

                    <p className="mt-2 body-font text-sm leading-6 text-gray-500">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-7 grid gap-3">
              {BENEFITS.map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle2
                    size={18}
                    className="shrink-0 text-[#F97316]"
                  />

                  <p className="body-font text-sm font-semibold text-gray-600">
                    {item}
                  </p>
                </div>
              ))}
            </div>

            <Link
              href="/register"
              className="mt-8 inline-flex rounded-xl bg-[#F97316] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600"
            >
              Create Free Profile
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
