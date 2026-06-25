"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  ClipboardList,
  Users,
  CalendarDays,
  Building2,
  BarChart3,
  CreditCard,
  Settings,
  ChevronDown,
  MoreHorizontal,
} from "lucide-react";
import SidebarWidget from "./SidebarWidget";
const navItems = [
  {
    icon: <LayoutDashboard size={20} />,
    name: "Dashboard",
    path: "/admin/dashboard",
  },
  {
    icon: <ClipboardList size={20} />,
    name: "Activity Logs",
    path: "/admin/activity-logs",
  },
 {
  icon: <Users size={20} />,
  name: "User Management",
  subItems: [
    {
      name: "Candidates",
      path: "/admin/users/candidates",
      pro: false,
    },
    {
      name: "Recruiters",
      path: "/admin/users/recruiters",
      pro: false,
    },
    {
      name: "Admin Users",
      path: "/admin/users/admin-users",
      pro: false,
    },
  ],
},
  {
    icon: <BriefcaseBusiness size={20} />,
    name: "Jobs",
    subItems: [
      { name: "All Jobs", path: "/admin/jobs/all", pro: false },
      { name: "Pending Jobs", path: "/admin/jobs/pending", pro: false },
      { name: "Featured Jobs", path: "/admin/jobs/featured", pro: false },
      { name: "Reported Jobs", path: "/admin/jobs/reported", pro: false },
    ],
  },
  {
    icon: <ClipboardList size={20} />,
    name: "Applications",
    path: "/admin/applications",
  },
  {
    icon: <Building2 size={20} />,
    name: "Verification",
    subItems: [
      { name: "Recruiter Verification", path: "/admin/verification/recruiters", pro: false },
      { name: "Company Documents", path: "/admin/verification/documents", pro: false },
      { name: "Endorsements", path: "/admin/verification/endorsements", pro: false },
    ],
  },
];

const othersItems = [
  {
    icon: <CreditCard size={20} />,
    name: "Plans & Payments",
    subItems: [
      { name: "Plans", path: "/admin/plans-payments/plans", pro: false },
      { name: "Subscriptions", path: "/admin/plans-payments/subscriptions", pro: false },
      { name: "Transactions", path: "/admin/plans-payments/transactions", pro: false },
      { name: "Invoices", path: "/admin/plans-payments/invoices", pro: false },
    ],
  },
  {
    icon: <BarChart3 size={20} />,
    name: "AI Resume",
    subItems: [
      { name: "Resume Builder Usage", path: "/admin/ai-resume/usage", pro: false },
      { name: "ATS Reports", path: "/admin/ai-resume/ats-reports", pro: false },
      { name: "AI Logs", path: "/admin/ai-resume/logs", pro: false },
    ],
  },
  {
    icon: <CalendarDays size={20} />,
    name: "CMS",
    subItems: [
      { name: "Pages", path: "/admin/cms/pages", pro: false },
      { name: "Blogs", path: "/admin/cms/blogs", pro: false },
      // { name: "FAQs", path: "/admin/cms/faqs", pro: false },
    ],
  },
  {
    icon: <ClipboardList size={20} />,
    name: "Notifications",
    subItems: [
      { name: "Email Logs", path: "/admin/notifications/email-logs", pro: false },
      { name: "SMS Logs", path: "/admin/notifications/sms-logs", pro: false },
      { name: "OTP Logs", path: "/admin/notifications/otp-logs", pro: false },
    ],
  },
  {
    icon: <BarChart3 size={20} />,
    name: "Reports",
    subItems: [
      { name: "Revenue Reports", path: "/admin/reports/revenue", pro: false },
      { name: "User Reports", path: "/admin/reports/users", pro: false },
      { name: "Job Reports", path: "/admin/reports/jobs", pro: false },
    ],
  },
  {
    icon: <Users size={20} />,
    name: "Support",
    subItems: [
      { name: "Enquiries", path: "/admin/support/enquiries", pro: false },
      { name: "Complaints", path: "/admin/support/complaints", pro: false },
    ],
  },
  {
    icon: <Settings size={20} />,
    name: "Settings",
    path: "/admin/settings",
    
  },
];


const AppSidebar = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();

  const [openSubmenu, setOpenSubmenu] = useState(null);
  const [subMenuHeight, setSubMenuHeight] = useState({});
  const subMenuRefs = useRef({});

  const isActive = useCallback((path) => path === pathname, [pathname]);

  const handleSubmenuToggle = (index, menuType) => {
    setOpenSubmenu((prev) =>
      prev?.type === menuType && prev?.index === index
        ? null
        : { type: menuType, index }
    );
  };

  const renderMenuItems = (items, menuType) => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              type="button"
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${
                !isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "lg:justify-start"
              }`}
            >
              <span>{nav.icon}</span>

              {(isExpanded || isHovered || isMobileOpen) && (
                <span className="menu-item-text">{nav.name}</span>
              )}

              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDown
                  size={18}
                  className={`ml-auto transition-transform duration-200 ${
                    openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
                      ? "rotate-180 text-orange-500"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                }`}
              >
                <span>{nav.icon}</span>

                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text">{nav.name}</span>
                )}
              </Link>
            )
          )}

          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="ml-9 mt-2 space-y-1">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      href={subItem.path}
                      className={`menu-dropdown-item ${
                        isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                      }`}
                    >
                      {subItem.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect --
     * The active route intentionally synchronizes the controlled submenu state.
     */
    let submenuMatched = false;

    ["main", "others"].forEach((menuType) => {
      const items = menuType === "main" ? navItems : othersItems;

      items.forEach((nav, index) => {
        nav.subItems?.forEach((subItem) => {
          if (isActive(subItem.path)) {
            setOpenSubmenu({ type: menuType, index });
            submenuMatched = true;
          }
        });
      });
    });

    if (!submenuMatched) setOpenSubmenu(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pathname, isActive]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;

      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prev) => ({
          ...prev,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  return (
    <aside
      className={`fixed left-0 top-0 z-50 mt-16 flex h-screen flex-col border-r border-gray-200 bg-white px-5 text-gray-900 transition-all duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 lg:mt-0 ${
        isExpanded || isMobileOpen || isHovered ? "w-[290px]" : "w-[90px]"
      } ${isMobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`flex pt-8 pb-4 ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link href="/recruiter/dashboard">
          {isExpanded || isHovered || isMobileOpen ? (
            <Image
              src="/images/logo/logo.svg"
              alt="KitchenJobs Logo"
              width={200}
              height={40}
            />
          ) : (
            <Image
              src="/images/logo/logo-icon.svg"
              alt="KitchenJobs Logo"
              width={32}
              height={32}
            />
          )}
        </Link>
      </div>

      <div className="no-scrollbar flex flex-col overflow-y-auto duration-300 ease-linear">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 flex text-xs uppercase leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Recruiter"
                ) : (
                  <MoreHorizontal size={20} />
                )}
              </h2>

              {renderMenuItems(navItems, "main")}
            </div>

            <div>
              <h2
                className={`mb-4 flex text-xs uppercase leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Account"
                ) : (
                  <MoreHorizontal size={20} />
                )}
              </h2>

              {renderMenuItems(othersItems, "others")}
            </div>
          </div>
        </nav>

        {isExpanded || isHovered || isMobileOpen ? <SidebarWidget /> : null}
      </div>
    </aside>
  );
};

export default AppSidebar;
