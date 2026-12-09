"use client";

import Link from "next/link";
import { buildInternshipFilterPath } from "@/lib/internshipFilterUrl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import {
  Menu,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { INTERNSHIP_MENU } from "@/constants/internshipMegaMenu";
import { JOBS_MENU } from "@/constants/jobsMegaMenu";
import AuthProfileMenu from "./AuthProfileMenu";
import { useAppSelector } from "@/redux/hooks";
import { useLanguage } from "@/i18n/useLanguage";

const resourceLinks = [
  { name: "Career Guide", href: "/career-guide" },
  { name: "Resume Tips", href: "/resume-tips" },
  { name: "Interview Tips", href: "/interview-tips" },
  { name: "Blog", href: "/blog" },
  { name: "Help Centre", href: "/help-center" },
  { name: "Contact Us", href: "/contact" },
];

const employerLinks = [
  { name: "Hire Talent", href: "/recruiter" },
  { name: "How It Works", href: "/recruiter#how-it-works" },
  { name: "Hiring Solutions", href: "/hiring-solutions" },
  { name: "Recruiter FAQs", href: "/recruiter-faqs" },
  { name: "Contact Sales", href: "/contact-sales" },
];

function getItemName(item) {
  return item?.name || item?.title || item?.label || "Menu Item";
}

function getItemHref(item) {
  const href = item?.href || item?.link || item?.url || "#";
  return /^\/jobs\/[^/]+$/.test(href) && !href.endsWith("-jobs")
    ? `${href}-jobs`
    : href;
}

function getMegaMenuLinks(menuData, rightKey) {
  const groups = Array.isArray(menuData)
    ? menuData
    : menuData && typeof menuData === "object"
      ? Object.values(menuData)
      : [];

  return groups.flatMap((item) => {
    const links = [];

    if (item?.href || item?.link || item?.url) {
      links.push(item);
    }

    if (Array.isArray(item?.items)) {
      links.push(...item.items);
    }

    if (Array.isArray(item?.links)) {
      links.push(...item.links);
    }

    if (Array.isArray(item?.children)) {
      links.push(...item.children);
    }

    if (Array.isArray(item?.[rightKey])) {
      links.push(
        ...item[rightKey].map((entry) =>
          typeof entry === "string"
            ? {
                label: entry,
                href:
                  rightKey === "internships"
                    ? buildInternshipFilterPath({ keyword: entry })
                    : "#",
              }
            : entry
        )
      );
    }

    return links;
  });
}

export default function MobileNav() {
  const { localeHref, t } = useLanguage();
  const { isAuthenticated, user } = useAppSelector(
    (state) => state.auth
  );
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);

  const [jobsOpen, setJobsOpen] = useState(false);
  const [internshipOpen, setInternshipOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [employersOpen, setEmployersOpen] = useState(false);
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const jobsLinks = getMegaMenuLinks(JOBS_MENU, "featured");
  const internshipLinks = getMegaMenuLinks(
    INTERNSHIP_MENU,
    "internships"
  );

  const closeMenu = () => setOpen(false);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    const triggerElement = triggerRef.current;
    document.body.style.overflow = "hidden";
    const focusFrame = window.requestAnimationFrame(() => closeRef.current?.focus());

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      triggerElement?.focus();
    };
  }, [open]);

  return (
    <>
      {/* Trigger */}

      <button
        ref={triggerRef}
        onClick={() => setOpen(true)}
        type="button"
        aria-label={t("openCandidateMenu")}
        className="
          lg:hidden

          w-11
          h-11

          rounded-xl

          hover:bg-orange-50

          flex
          items-center
          justify-center
        "
      >
        <Menu size={24} />
      </button>

      {/* Overlay */}

      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("candidateNavigation")}
        aria-hidden={!open}
        onClick={closeMenu}
        onKeyDown={(event) => {
          if (event.key === "Escape") closeMenu();
        }}
        className={`
          fixed
          inset-0
          z-[9500]
          overflow-hidden
lg:hidden
          transition-all
          duration-300

          ${
            open
              ? "visible bg-black/40"
              : "hidden bg-transparent"
          }
        `}
      >
        {/* Drawer */}

        <div
          onClick={(event) => event.stopPropagation()}
          onTransitionEnd={(event) => {
            if (open && event.target === event.currentTarget) closeRef.current?.focus();
          }}
          className={`
            absolute
            top-0
            right-0

            flex
            h-full
            flex-col
            w-[85%]
            max-w-[380px]

            bg-white

            shadow-2xl

            transition-transform
            duration-300

            ${
              open
                ? "translate-x-0"
                : "translate-x-full"
            }
          `}
        >
          {/* Header */}

          <div
            className="
              flex
              items-center
              justify-between

              shrink-0
              px-5
              pb-4
              pt-[calc(1rem+env(safe-area-inset-top))]

              border-b
            "
          >
            <Link href={localeHref("/")} onClick={closeMenu} aria-label="KitchenJobs home">
              <Image
                src="/images/logo/kitchenjobs.svg"
                alt="KitchenJobs.in"
                width={54}
                height={54}
                className="h-11 w-auto object-contain"
              />
            </Link>

            <button
              ref={closeRef}
              type="button"
              aria-label={t("closeCandidateMenu")}
              onClick={closeMenu}
              className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <X size={24} />
            </button>
          </div>

          {/* Menu */}

          <div className="flex-1 overflow-y-auto bg-white p-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
            {/* Jobs */}

            <button
              onClick={() => setJobsOpen(!jobsOpen)}
              className="
                w-full

                flex
                items-center
                justify-between

                py-4
              "
            >
              {t("jobs")}

              {jobsOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {jobsOpen && (
              <div
                className="
                  ml-4
                  flex
                  flex-col
                  gap-3
                  pb-4
                "
              >
                {jobsLinks.map((item, index) => (
                  <Link
                    key={index}
                    href={localeHref(getItemHref(item))}
                    onClick={closeMenu}
                  >
                    {getItemName(item)}
                  </Link>
                ))}

                <Link href={localeHref("/jobs")} onClick={closeMenu}>
                  {t("viewAllJobs")}
                </Link>

                <Link href={localeHref("/companies")} onClick={closeMenu}>
                  {t("companies")}
                </Link>
              </div>
            )}

            {/* Internship */}

            <button
              onClick={() =>
                setInternshipOpen(!internshipOpen)
              }
              className="
                w-full

                flex
                items-center
                justify-between

                py-4
              "
            >
              {t("internships")}

              {internshipOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {internshipOpen && (
              <div
                className="
                  ml-4
                  flex
                  flex-col
                  gap-3
                  pb-4
                "
              >
                {internshipLinks.map((item, index) => (
                  <Link
                    key={index}
                    href={localeHref(getItemHref(item))}
                    onClick={closeMenu}
                  >
                    {getItemName(item)}
                  </Link>
                ))}

                <Link href={localeHref("/internships")} onClick={closeMenu}>
                  {t("viewAll")}
                </Link>
              </div>
            )}

            <Link
              href={localeHref("/companies")}
              onClick={closeMenu}
              className="
                block
                py-4
              "
            >
              {t("companies")}
            </Link>

            {/* Resources */}

            <button
              onClick={() =>
                setResourcesOpen(!resourcesOpen)
              }
              className="
                w-full

                flex
                items-center
                justify-between

                py-4
              "
            >
              {t("careerResources")}

              {resourcesOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {resourcesOpen && (
              <div
                className="
                  ml-4
                  flex
                  flex-col
                  gap-3
                  pb-4
                "
              >
                {resourceLinks.map((item, index) => (
                  <Link
                    key={index}
                    href={localeHref(item.href)}
                    onClick={closeMenu}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            )}

            {/* For Employers */}

            <button
              onClick={() =>
                setEmployersOpen(!employersOpen)
              }
              className="
                w-full

                flex
                items-center
                justify-between

                py-4
              "
            >
              {t("forEmployers")}

              {employersOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {employersOpen && (
              <div
                className="
                  ml-4
                  flex
                  flex-col
                  gap-3
                  pb-4
                "
              >
                {employerLinks.map((item, index) => (
                  <Link
                    key={index}
                    href={localeHref(item.href)}
                    onClick={closeMenu}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            )}

            <hr className="my-5" />

            {isAuthenticated && user ? (
              <AuthProfileMenu user={user} mobile onNavigate={closeMenu} />
            ) : (
              <>
                <Link
                  href={localeHref("/login")}
                  onClick={closeMenu}
                  className="block py-3"
                >
                  {t("login")}
                </Link>
                <button
                  type="button"
                  aria-expanded={registrationOpen}
                  onClick={() => setRegistrationOpen((current) => !current)}
                  className="flex w-full items-center justify-between py-3 text-left"
                >
                  {t("register")}
                  {registrationOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                {registrationOpen ? (
                  <div className="mb-3 ml-3 space-y-2 border-l-2 border-orange-100 pl-4">
                    <Link href={localeHref("/register")} onClick={closeMenu} className="block rounded-lg py-2">
                      <strong className="block text-sm">{t("lookingForJob")}</strong>
                      <span className="text-xs text-gray-500">{t("candidateRegistrationHelp")}</span>
                    </Link>
                    <Link href="/recruiter/register" onClick={closeMenu} className="block rounded-lg py-2">
                      <strong className="block text-sm">{t("hiringStaff")}</strong>
                      <span className="text-xs text-gray-500">{t("recruiterRegistrationHelp")}</span>
                    </Link>
                  </div>
                ) : null}
                <Link
                  href="/recruiter"
                  onClick={closeMenu}
                  className="mt-5 flex w-full items-center justify-center rounded-xl bg-[#F97316] py-3 font-semibold text-white shadow-lg shadow-orange-200"
                >
                  {t("hireTalent")}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}




