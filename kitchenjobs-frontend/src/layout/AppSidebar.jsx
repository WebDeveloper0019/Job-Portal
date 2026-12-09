"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { getAdminAccess, getAdminHomePath } from "@/lib/adminAccess";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  ClipboardList,
  Users,
  CalendarDays,
  Building2,
  BarChart3,
  CreditCard,
  FileText,
  Settings,
  ChevronDown,
  MoreHorizontal,
} from "lucide-react";
const navItems = [
  {
    icon: <LayoutDashboard size={20} />,
    name: "Dashboard",
    path: "/kj-ops-console/dashboard",
    module: "dashboard",
  },
  {
    icon: <Users size={20} />,
    name: "Users",
    modules: ["candidates", "recruiters", "admin_management"],
    subItems: [
      { name: "Candidates", path: "/kj-ops-console/users/candidates", module: "candidates", pro: false },
      { name: "Recruiters", path: "/kj-ops-console/users/recruiters", module: "recruiters", pro: false },
      { name: "Deletion Recovery", path: "/kj-ops-console/users/deleted", modules: ["candidates", "recruiters"], pro: false },
      { name: "Admin Users", path: "/kj-ops-console/users/admin-users", module: "admin_management", pro: false },
    ],
  },
  {
    icon: <BriefcaseBusiness size={20} />,
    name: "Jobs",
    module: "jobs",
    subItems: [
      { name: "All Jobs", path: "/kj-ops-console/jobs/all", pro: false },
      { name: "Pending Jobs", path: "/kj-ops-console/jobs/pending", pro: false },
      { name: "Featured Jobs", path: "/kj-ops-console/jobs/featured", pro: false },
      { name: "Reported Jobs", path: "/kj-ops-console/jobs/reported", pro: false },
    ],
  },
  {
    icon: <ClipboardList size={20} />,
    name: "Applications",
    path: "/kj-ops-console/applications",
    module: "applications",
  },
  {
    icon: <Building2 size={20} />,
    name: "Verification",
    module: "verification",
    subItems: [
      { name: "Recruiter Verification", path: "/kj-ops-console/verification/recruiters", pro: false },
      { name: "Company Documents", path: "/kj-ops-console/verification/documents", pro: false },
      { name: "Endorsements", path: "/kj-ops-console/verification/endorsements", pro: false },
      { name: "Company Content", path: "/kj-ops-console/verification/company-content", pro: false },
    ],
  },
];

const othersItems = [
  {
    icon: <CreditCard size={20} />,
    name: "Plans & Payments",
    module: "billing",
    subItems: [
      { name: "Plans", path: "/kj-ops-console/plans-payments/plans", pro: false },
      { name: "Coupons", path: "/kj-ops-console/plans-payments/coupons", pro: false },
      { name: "Subscriptions", path: "/kj-ops-console/plans-payments/subscriptions", pro: false },
      { name: "Transactions", path: "/kj-ops-console/plans-payments/transactions", pro: false },
      { name: "Invoices", path: "/kj-ops-console/plans-payments/invoices", pro: false },
    ],
  },
  {
    icon: <ClipboardList size={20} />,
    name: "Notifications",
    module: "notifications",
    subItems: [
      { name: "Smart Job Alerts", path: "/kj-ops-console/notifications/job-alerts", pro: false },
      { name: "Newsletter", path: "/kj-ops-console/notifications/newsletter", pro: false },
      { name: "Email Logs", path: "/kj-ops-console/notifications/email-logs", pro: false },
      { name: "SMS Logs", path: "/kj-ops-console/notifications/sms-logs", pro: false },
    ],
  },
  {
    icon: <BarChart3 size={20} />,
    name: "Reports",
    module: "reports",
    subItems: [
      { name: "Revenue Reports", path: "/kj-ops-console/reports/revenue", pro: false },
      { name: "User Reports", path: "/kj-ops-console/reports/users", pro: false },
      { name: "Activation Funnel", path: "/kj-ops-console/reports/activation", pro: false },
      { name: "Marketplace Health", path: "/kj-ops-console/reports/marketplace-health", pro: false },
      { name: "Job Reports", path: "/kj-ops-console/reports/jobs", pro: false },
    ],
  },
  {
    icon: <Users size={20} />,
    name: "Support",
    module: "support",
    subItems: [
      { name: "Ticket Inbox", path: "/kj-ops-console/support/tickets", pro: false },
      { name: "Enquiries", path: "/kj-ops-console/support/enquiries", pro: false },
      { name: "Complaints", path: "/kj-ops-console/support/complaints", pro: false },
      { name: "Help Articles", path: "/kj-ops-console/support/articles", pro: false },
    ],
  },

  {
    icon: <Settings size={20} />,
    name: "Administration",
    modules: ["settings", "master_data", "audit_logs"],
    subItems: [
      { name: "Platform Settings", path: "/kj-ops-console/settings", module: "settings", pro: false },
      { name: "Operational Health", path: "/kj-ops-console/settings/operational-health", module: "settings", pro: false },
      { name: "Production Incidents", path: "/kj-ops-console/settings/incidents", module: "settings", pro: false },
      { name: "Tax & Invoices", path: "/kj-ops-console/settings/tax", module: "settings", pro: false },
      { name: "Send Email", path: "/kj-ops-console/settings/direct-email", module: "settings", pro: false },
      { name: "Roles & Permissions", path: "/kj-ops-console/settings/roles", module: "settings", pro: false },
      { name: "Master Data", path: "/kj-ops-console/settings/master-data", module: "master_data", pro: false },
      { name: "Audit Logs", path: "/kj-ops-console/activity-logs", module: "audit_logs", pro: false },
    ],
  },
  {
    icon: <FileText size={20} />,
    name: "CMS",
    module: "cms",
    subItems: [
      { name: "Blogs", path: "/kj-ops-console/cms/blogs", pro: false },
      { name: "Add Blog Post", path: "/kj-ops-console/cms/blogs/add", pro: false },
      { name: "Categories", path: "/kj-ops-console/cms/categories", pro: false },
    ],
  },
];
const AppSidebar = ({ admin }) => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, closeMobileSidebar } = useSidebar();
  const pathname = usePathname();

  const [openSubmenu, setOpenSubmenu] = useState(null);
  const [subMenuHeight, setSubMenuHeight] = useState({});
  const subMenuRefs = useRef({});
  const access = useMemo(() => getAdminAccess(admin), [admin]);
  const filterAccessibleItems = useCallback((items) => items.flatMap((item) => {
    const itemModules = item.modules || (item.module ? [item.module] : []);
    const itemVisible = access.unrestricted || itemModules.some((moduleName) => access.modules.has(moduleName));
    if (!itemVisible) return [];
    if (!item.subItems) return [item];
    const subItems = item.subItems.filter((subItem) => {
      const subModules = subItem.modules || (subItem.module ? [subItem.module] : itemModules);
      return access.unrestricted || subModules.some((moduleName) => access.modules.has(moduleName));
    });
    return subItems.length ? [{ ...item, subItems }] : [];
  }), [access]);
  const visibleNavItems = useMemo(
    () => filterAccessibleItems(navItems),
    [filterAccessibleItems]
  );
  const visibleOtherItems = useMemo(
    () => filterAccessibleItems(othersItems),
    [filterAccessibleItems]
  );
  const homePath = getAdminHomePath(admin);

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
                onClick={closeMobileSidebar}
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
                      onClick={closeMobileSidebar}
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
      const items = menuType === "main" ? visibleNavItems : visibleOtherItems;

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
  }, [pathname, isActive, visibleNavItems, visibleOtherItems]);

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
      className={`fixed left-0 top-0 z-50 flex h-dvh flex-col border-r border-gray-200 bg-white px-4 text-gray-900 transition-all duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 lg:px-5 ${
        isExpanded || isMobileOpen || isHovered ? "w-[290px]" : "w-[90px]"
      } ${isMobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`flex shrink-0 border-b border-gray-100 pb-4 pt-5 lg:border-b-0 lg:pt-8 ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link href={homePath} onClick={closeMobileSidebar}>
          {isExpanded || isHovered || isMobileOpen ? (
            <Image
              src="/images/logo/kitchenjobs.svg"
              alt="KitchenJobs Logo"
              width={118}
              height={44}
              className="h-auto max-h-14 w-auto max-w-[130px]"
            />
          ) : (
            <Image
              src="/images/logo/logo-icon.svg"
              alt="KitchenJobs Logo"
              width={32}
              height={32}
              className="h-8 w-8"
            />
          )}
        </Link>
      </div>

      <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto py-4 duration-300 ease-linear">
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
                  "Admin"
                ) : (
                  <MoreHorizontal size={20} />
                )}
              </h2>

              {renderMenuItems(visibleNavItems, "main")}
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
                  "Operations"
                ) : (
                  <MoreHorizontal size={20} />
                )}
              </h2>

              {renderMenuItems(visibleOtherItems, "others")}
            </div>
          </div>
        </nav>

      </div>
    </aside>
  );
};

export default AppSidebar;



