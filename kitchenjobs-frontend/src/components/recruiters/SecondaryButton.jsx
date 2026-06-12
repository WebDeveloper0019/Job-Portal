import Link from "next/link";

export default function SecondaryButton({ href, children }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center rounded-xl border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-[#F97316] transition hover:bg-orange-50"
    >
      {children}
    </Link>
  );
}