import Image from "next/image";
import Link from "next/link";

export default function Logo() {
  return (
    <Link
      href="/"
      className="group flex shrink-0 items-center rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"
      aria-label="KitchenJobs home"
    >
      <Image
        src="/images/logo/kitchenjobs.svg"
        alt="KitchenJobs.in"
        width={110}
        height={80}
        priority
        className="  object-contain transition duration-300 group-hover:scale-[1.02] "
      />
    </Link>
  );
}


