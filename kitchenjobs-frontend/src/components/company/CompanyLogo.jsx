import Image from "next/image";

export default function CompanyLogo({ src, name, sizes = "64px" }) {
  const candidateUrl = typeof src === "string" ? src.trim() : "";
  const logoUrl = /\/images\/dashboard\/company-logo\d+\.svg(?:\?.*)?$/i.test(candidateUrl)
    ? ""
    : candidateUrl;
  const initial = String(name || "K").trim().charAt(0).toUpperCase() || "K";

  if (!logoUrl) {
    return (
      <span aria-hidden="true" className="grid h-full w-full place-items-center">
        {initial}
      </span>
    );
  }

  return (
    <Image
      src={logoUrl}
      alt={`${name || "Company"} logo`}
      fill
      sizes={sizes}
      unoptimized
      className="object-contain p-1.5"
    />
  );
}
