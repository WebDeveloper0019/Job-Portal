export const ADMIN_MODULE_PATHS = {
  dashboard: "/kj-ops-console/dashboard",
  reports: "/kj-ops-console/reports/revenue",
  candidates: "/kj-ops-console/users/candidates",
  recruiters: "/kj-ops-console/users/recruiters",
  jobs: "/kj-ops-console/jobs/all",
  applications: "/kj-ops-console/applications",
  verification: "/kj-ops-console/verification/recruiters",
  billing: "/kj-ops-console/plans-payments/plans",
  notifications: "/kj-ops-console/notifications/job-alerts",
  support: "/kj-ops-console/support/enquiries",
  cms: "/kj-ops-console/cms/blogs",
  master_data: "/kj-ops-console/settings/master-data",
  audit_logs: "/kj-ops-console/activity-logs",
  admin_management: "/kj-ops-console/users/admin-users",
  settings: "/kj-ops-console/settings",
};

export const SUPREME_ONLY_ADMIN_MODULES = new Set([
  "admin_management",
  "settings",
  "audit_logs",
]);

const ADMIN_ROUTE_MODULES = [
  ["/kj-ops-console/dashboard", "dashboard"],
  ["/kj-ops-console/reports", "reports"],
  ["/kj-ops-console/users/admin-users", "admin_management"],
  ["/kj-ops-console/users/recruiters", "recruiters"],
  ["/kj-ops-console/users/candidates", "candidates"],
  ["/kj-ops-console/jobs", "jobs"],
  ["/kj-ops-console/applications", "applications"],
  ["/kj-ops-console/verification", "verification"],
  ["/kj-ops-console/plans-payments", "billing"],
  ["/kj-ops-console/notifications", "notifications"],
  ["/kj-ops-console/support", "support"],
  ["/kj-ops-console/cms", "cms"],
  ["/kj-ops-console/settings/master-data", "master_data"],
  ["/kj-ops-console/settings", "settings"],
  ["/kj-ops-console/activity-logs", "audit_logs"],
];

const routeMatchesPrefix = (pathname, prefix) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

export const getAdminModuleForPath = (pathname = "") => {
  if (routeMatchesPrefix(pathname, "/kj-ops-console/profile")) return "";
  if (pathname === "/kj-ops-console") return "dashboard";
  if (routeMatchesPrefix(pathname, "/kj-ops-console/users/deleted")) return "deleted_users";

  const match = ADMIN_ROUTE_MODULES.find(([prefix]) =>
    routeMatchesPrefix(pathname, prefix)
  );
  return match?.[1] ?? null;
};

export const getAdminAccess = (admin) => {
  const assignment =
    admin?.assignment || admin?.access || admin?.adminAccess || {};
  const modules = assignment.modules ?? admin?.modules;
  const isOwner = assignment.isOwner ?? admin?.isOwner;

  const unrestricted = Boolean(isOwner);
  const normalizedModules = new Set(Array.isArray(modules) ? modules : []);
  if (normalizedModules.has("users")) {
    normalizedModules.add("candidates");
    normalizedModules.add("recruiters");
  }
  if (!unrestricted) {
    for (const moduleName of SUPREME_ONLY_ADMIN_MODULES) {
      normalizedModules.delete(moduleName);
    }
  }

  return {
    unrestricted,
    modules: normalizedModules,
    permissionLevel: unrestricted ? "editor" : assignment.permissionLevel || admin?.permissionLevel || "viewer",
    canDeleteUsers: unrestricted || Boolean(assignment.canDeleteUsers ?? admin?.canDeleteUsers),
  };
};

export const adminCanAccess = (admin, moduleName) => {
  const access = getAdminAccess(admin);
  if (SUPREME_ONLY_ADMIN_MODULES.has(moduleName)) return access.unrestricted;
  return access.unrestricted || access.modules.has(moduleName);
};

export const adminCanAccessPath = (admin, pathname) => {
  const moduleName = getAdminModuleForPath(pathname);
  if (moduleName === null) return false;
  if (moduleName === "") return true;
  if (moduleName === "deleted_users") {
    return adminCanAccess(admin, "candidates") || adminCanAccess(admin, "recruiters");
  }
  return adminCanAccess(admin, moduleName);
};

export const getAdminHomePath = (admin) => {
  const access = getAdminAccess(admin);
  if (access.unrestricted) return ADMIN_MODULE_PATHS.reports;

  const firstModule = Object.keys(ADMIN_MODULE_PATHS).find((moduleName) =>
    access.modules.has(moduleName)
  );
  return ADMIN_MODULE_PATHS[firstModule] || "/kj-ops-console/profile";
};
