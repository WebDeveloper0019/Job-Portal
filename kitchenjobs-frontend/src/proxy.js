import { NextResponse } from "next/server";
import { isPrettyJobFilterPath } from "@/lib/jobFilterUrl";
import { isPrettyInternshipFilterPath } from "@/lib/internshipFilterUrl";
import { isValidOpportunityDetailSlug } from "@/lib/opportunityUrl";
import { createContentSecurityPolicy } from "@/lib/contentSecurityPolicy.mjs";

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const adminLoginPath = "/kj-ops-access";
  const adminConsolePath = "/kj-ops-console";
  const nonce = btoa(crypto.randomUUID());
  const contentSecurityPolicy = createContentSecurityPolicy({
    nonce,
    isDevelopment: process.env.NODE_ENV !== "production",
  });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);

  const secure = (response) => {
    response.headers.set("Content-Security-Policy", contentSecurityPolicy);
    return response;
  };
  const next = () =>
    secure(
      NextResponse.next({
        request: { headers: requestHeaders },
      })
    );
  const redirect = (path) =>
    secure(NextResponse.redirect(new URL(path, request.url)));

  if (pathname === "/") {
    const dashboardPath = await getAuthenticatedDashboardPath(request);
    return dashboardPath ? redirect(dashboardPath) : next();
  }

  if (pathname === adminLoginPath) {
    const hasAdminAccess = await hasAuthenticatedAdminSession(request);
    if (hasAdminAccess) return redirect(`${adminConsolePath}/dashboard`);
    return next();
  }

  if (pathname === `${adminLoginPath}/forgot-password`) {
    return next();
  }

  if (pathname === `${adminLoginPath}/reset-password`) {
    return next();
  }

  if (pathname === adminConsolePath || pathname.startsWith(`${adminConsolePath}/`)) {
    const hasAdminAccess = await hasAuthenticatedAdminSession(request);
    if (!hasAdminAccess) return redirect(adminLoginPath);
    if (pathname === adminConsolePath) return redirect(`${adminConsolePath}/dashboard`);
    return next();
  }

  if (
    pathname === "/admin-login" ||
    pathname === "/admin-forgot-password" ||
    pathname === "/admin-reset-password"
  ) {
    return redirect("/");
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const adminDashboardPath = await getAuthenticatedAdminDashboardPath(request);
    if (adminDashboardPath) return redirect(adminDashboardPath);

    const userDashboardPath = await getAuthenticatedDashboardPath(request);
    return userDashboardPath ? redirect(userDashboardPath) : redirect("/");
  }

  const segments = pathname.split("/").filter(Boolean);
  if (
    segments.length === 2 &&
    segments[0] === "jobs" &&
    !isPrettyJobFilterPath(pathname) &&
    !isValidOpportunityDetailSlug(segments[1], "job")
  ) {
    return redirect("/jobs");
  }
  if (
    segments.length === 2 &&
    segments[0] === "internships" &&
    !isPrettyInternshipFilterPath(pathname) &&
    !isValidOpportunityDetailSlug(segments[1], "internship")
  ) {
    return redirect("/internships");
  }

  if (
    !isPrettyJobFilterPath(pathname) &&
    !isPrettyInternshipFilterPath(pathname)
  ) {
    return next();
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname.startsWith("/internships")
    ? "/internships"
    : "/jobs";
  url.searchParams.set("prettyPath", pathname);

  return secure(
    NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    })
  );
}

const getAuthenticatedDashboardPath = async (request) => {
  const token = request.cookies.get("kj_access_token")?.value;
  const backendUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");

  if (!token) return "";

  const fallbackDashboardPath = getDashboardPathFromAccessToken(token);
  if (!backendUrl) return fallbackDashboardPath;

  try {
    const response = await fetch(`${backendUrl}/auth/me`, {
      headers: {
        Cookie: request.headers.get("cookie") || "",
      },
      cache: "no-store",
    });
    if (!response.ok) return "";

    const result = await response.json();
    const role = result.data?.user?.role;
    if (!role) return "";

    return role === "recruiter"
      ? "/recruiter/dashboard"
      : "/candidate/dashboard";
  } catch {
    return fallbackDashboardPath;
  }
};

const getDashboardPathFromAccessToken = (token = "") => {
  try {
    const [, payload] = token.split(".");
    if (!payload) return "";

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(base64));

    if (decoded.role === "recruiter") return "/recruiter/dashboard";
    if (decoded.role === "candidate") return "/candidate/dashboard";
    return "";
  } catch {
    return "";
  }
};

const getAuthenticatedAdminDashboardPath = async (request) => {
  const hasAdminAccess = await hasAuthenticatedAdminSession(request);
  return hasAdminAccess ? "/kj-ops-console/dashboard" : "";
};

const hasAuthenticatedAdminSession = async (request) => {
  const token = request.cookies.get("kj_admin_access_token")?.value;
  const backendUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");

  if (!token || !backendUrl) return false;

  try {
    const response = await fetch(`${backendUrl}/admin-auth/me`, {
      headers: {
        Cookie: request.headers.get("cookie") || "",
      },
      cache: "no-store",
    });

    if (!response.ok) return false;

    const result = await response.json();
    return result?.success === true && result.data?.admin?.role === "admin";
  } catch {
    return false;
  }
};

export const config = {
  matcher: [
    {
      source:
        "/((?!api|_next/static|_next/image|images|favicon.ico|sitemap.xml|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};

