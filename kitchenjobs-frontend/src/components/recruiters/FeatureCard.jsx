import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function FeatureCard({ title, text, icon: Icon, href = "/contact" }) {
  return (
    <div className="group rounded-[30px] border border-orange-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-[0_20px_55px_rgba(249,115,22,0.12)]">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316] transition group-hover:bg-[#F97316] group-hover:text-white">
        <Icon size={24} />
      </div>

      <h3 className="mt-5 heading-font text-xl font-bold text-[#1F2937]">
        {title}
      </h3>

      <p className="mt-3 text-sm leading-7 text-gray-500">
        {text}
      </p>

      <Link
        href={href}
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#F97316]"
      >
        Get in touch
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}