import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/i18n/useLanguage";

export default function Logo() {
  const { localeHref } = useLanguage();
  return (
    <Link
      href={localeHref("/")}
      className="group flex shrink-0 items-center rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"
      aria-label="KitchenJobs home"
    >
      <Image
        src="/images/logo/kitchenjobs.svg"
        alt="KitchenJobs.in"
        width={110}
        height={110}
        priority
        className="h-14 w-14 object-contain transition duration-300 group-hover:scale-[1.02] lg:h-20 lg:w-20"
      />
    </Link>
  );
}


