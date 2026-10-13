import Link from "next/link";
import { Building2 } from "lucide-react";

import { INTERNSHIP_MENU } from "@/constants/internshipMegaMenu";
import { JOBS_MENU } from "@/constants/jobsMegaMenu";
import CategoryMegaMenu from "./mega-menu/CategoryMegaMenu";
import MegaMenu from "./mega-menu/MegaMenu";
import Dropdown from "./dropdowns/Dropdown";
import AuthProfileMenu from "./AuthProfileMenu";
import { useAppSelector } from "@/redux/hooks";
import { LanguageSelector, useLanguage } from "@/i18n/useLanguage";

const resourceLinks = [
  { key: "careerGuide", href: "/career-guide" },
  { key: "resumeTips", href: "/resume-tips" },
  { key: "interviewTips", href: "/interview-tips" },
  { key: "blog", href: "/blog" },
  { key: "helpCenter", href: "/help-center" },
  { key: "contactUs", href: "/contact" },
];

const employerLinks = [
  { key: "hiringSolutions", href: "/hiring-solutions" },
  { key: "recruiterFaqs", href: "/recruiter-faqs" },
  { key: "contactSales", href: "/contact-sales" },
];

export default function DesktopNav() {
  const { localeHref, t } = useLanguage();
  const { isAuthenticated, user } = useAppSelector(
    (state) => state.auth
  );
  const localizedResources = resourceLinks.map((item) => ({ ...item, name: t(item.key) }));
  const localizedEmployerLinks = employerLinks.map((item) => ({ ...item, name: t(item.key) }));
  return (
    <nav className="hidden heading-font items-center lg:flex">
      <div className="flex items-center gap-4 xl:gap-7">
        
        <CategoryMegaMenu
          
          title={t("jobs")}
          menuData={JOBS_MENU}
          rightTitle={t("kitchenRoles")}
          rightKey="featured"
          browseText={t("viewAllJobs")}
          browseHref="/jobs"
          secondaryText={t("viewHiringCompanies")}
          secondaryHref="/companies"
          leftWidth="w-[220px]"
        />

        <MegaMenu
          title={t("internships")}
          menuData={INTERNSHIP_MENU}
          rightTitle={t("trainingRoles")}
          rightKey="internships"
          browseText={t("viewAll")}
          browseHref="/internships"
          leftWidth="w-[220px]"
        />

        <Link
          href={localeHref("/companies")}
          className="flex items-center gap-2 text-[15px] font-medium text-gray-700 transition-colors duration-300 hover:text-[#F97316]"
        >
          <Building2 size={16} />
          {t("companies")}
        </Link>

        <Dropdown title={t("careerResources")} links={localizedResources} />

        <Dropdown title={t("forEmployers")} links={localizedEmployerLinks} />
      </div>

      <div className="ml-8 flex items-center gap-3 xl:ml-12">
        <LanguageSelector compact />
        {isAuthenticated && user ? (
          <AuthProfileMenu user={user} />
        ) : (
          <>
            <Link
          href={localeHref("/login")}
          className="hidden items-center justify-center rounded-xl px-4 py-2.5 font-medium text-gray-700 transition-all hover:bg-orange-50 xl:flex"
        >
          {t("login")}
        </Link>

            <Link
          href={localeHref("/register")}
          className="hidden items-center justify-center rounded-xl border border-orange-200 px-5 py-2.5 font-medium transition-all hover:bg-orange-50 xl:flex"
        >
          {t("register")}
        </Link>

            <Link
          href="/recruiter"
          className="flex items-center justify-center rounded-xl bg-[#F97316] px-6 py-3 font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300"
        >
          {t("hireTalent")}
        </Link>
          </>
        )}
      </div>
    </nav>
  );
}

