"use client";

import { useEffect, useState } from "react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaYoutube } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { apiFetch } from "@/lib/apiClient";
import { useLanguage } from "@/i18n/useLanguage";

const NETWORKS = [
  ["linkedin", "LinkedIn", FaLinkedinIn],
  ["instagram", "Instagram", FaInstagram],
  ["facebook", "Facebook", FaFacebookF],
  ["twitter", "X", FaXTwitter],
  ["youtube", "YouTube", FaYoutube],
];

export default function PlatformSocialLinks({ tone = "light", showLabel = true, className = "" }) {
  const { t } = useLanguage();
  const [links, setLinks] = useState({});

  useEffect(() => {
    let active = true;
    apiFetch("/site-settings")
      .then((response) => response.ok ? response.json() : null)
      .then((result) => {
        if (active) setLinks(result?.data?.socialLinks || {});
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const configured = NETWORKS.filter(([network]) => Boolean(links[network]));
  if (!configured.length) return null;

  const dark = tone === "dark";
  return (
    <div className={className}>
      {showLabel ? (
        <p className={`mb-3 text-sm font-bold ${dark ? "text-gray-300" : "text-gray-700"}`}>
          {t("followKitchenJobs")}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {configured.map(([network, label, Icon]) => (
          <a
            key={network}
            href={links[network]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${label} — KitchenJobs`}
            title={label}
            className={`grid h-10 w-10 place-items-center rounded-full border transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${dark ? "border-white/15 bg-white/5 text-gray-300 hover:border-orange-400 hover:text-orange-400" : "border-orange-100 bg-orange-50 text-orange-600 hover:border-orange-300 hover:bg-orange-100"}`}
          >
            <Icon size={17} aria-hidden="true" />
          </a>
        ))}
      </div>
    </div>
  );
}
