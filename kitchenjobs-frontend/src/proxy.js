import { NextResponse } from "next/server";
import { isPrettyJobFilterPath } from "@/lib/jobFilterUrl";
import { isPrettyInternshipFilterPath } from "@/lib/internshipFilterUrl";
import { isValidOpportunityDetailSlug } from "@/lib/opportunityUrl";
import { createContentSecurityPolicy } from "@/lib/contentSecurityPolicy.mjs";
import { assertFrontendRuntimeConfiguration } from "@/lib/frontendRuntimeConfig.mjs";

let runtimeConfigurationValidated = false;

export async function proxy(request) {
  if (!runtimeConfigurationValidated) {
    assertFrontendRuntimeConfiguration();
    runtimeConfigurationValidated = true;
  }

  const { pathname } = request.nextUrl;
  const refreshedSession = await refreshRequestSession(request);
  const adminLoginPath = "/kj-ops-access";
  const adminConsolePath = "/kj-ops-console";
  const contentSecurityPolicy = createContentSecurityPolicy({
    isDevelopment: process.env.NODE_ENV !== "production",
  });

  const secure = (response) => {
    for (const cookie of refreshedSession?.setCookieHeaders || []) {
      response.headers.append("set-cookie", cookie);
    }
    response.headers.set("Content-Security-Policy", contentSecurityPolicy);
    const isListingPage =
      pathname === "/jobs" ||
      pathname === "/internships" ||
      isPrettyJobFilterPath(pathname) ||
      isPrettyInternshipFilterPath(pathname);
    const hasUtilityQuery = [...request.nextUrl.searchParams.keys()].some(
      (key) => key !== "prettyPath"
    );
    if (isListingPage && hasUtilityQuery) {
      response.headers.set("X-Robots-Tag", "noindex, follow");
    }
    if (isListingPage) {
      const siteBase = String(
        process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
      ).replace(/\/$/, "");
      response.headers.set("Link", `<${siteBase}${pathname}>; rel="canonical"`);
    }
    return response;
  };
  const next = () =>
    secure(
      NextResponse.next(
        refreshedSession?.requestHeaders
          ? { request: { headers: refreshedSession.requestHeaders } }
          : undefined
      )
    );
  const redirect = (path) =>
    secure(NextResponse.redirect(new URL(path, request.url)));
  const notFound = () =>
    secure(NextResponse.rewrite(new URL("/__not-found", request.url)));

  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/recruiter" ||
    pathname === "/recruiter/register"
  ) {
    const dashboardPath = await getAuthenticatedDashboardPath(
      request,
      refreshedSession?.user
    );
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
    return notFound();
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return notFound();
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
    NextResponse.rewrite(
      url,
      refreshedSession?.requestHeaders
        ? { request: { headers: refreshedSession.requestHeaders } }
        : undefined
    )
  );
}

const getSetCookieHeaders = (headers) => {
  if (typeof headers?.getSetCookie === "function") return headers.getSetCookie();
  const cookie = headers?.get?.("set-cookie");
  return cookie ? [cookie] : [];
};

const mergeCookieHeader = (cookieHeader = "", setCookieHeaders = []) => {
  const cookies = new Map();
  String(cookieHeader || "")
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean)
    .forEach((item) => {
      const separator = item.indexOf("=");
      if (separator > 0) cookies.set(item.slice(0, separator), item.slice(separator + 1));
    });
  setCookieHeaders.forEach((header) => {
    const pair = String(header || "").split(";", 1)[0];
    const separator = pair.indexOf("=");
    if (separator > 0) cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
  });
  return [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
};

export const refreshRequestSession = async (request) => {
  if (request.cookies.get("kj_access_token")?.value) return null;
  if (!request.cookies.get("kj_refresh_token")?.value) return null;
  const backendUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");
  if (!backendUrl) return null;

  try {
    let cookieHeader = request.headers.get("cookie") || "";
    let csrfToken = request.cookies.get("kj_csrf_token")?.value || "";
    const setCookieHeaders = [];

    if (!csrfToken) {
      const csrfResponse = await fetch(`${backendUrl}/auth/csrf`, {
        headers: { Cookie: cookieHeader },
        cache: "no-store",
      });
      if (!csrfResponse.ok) return null;
      const csrfResult = await csrfResponse.json().catch(() => ({}));
      csrfToken = csrfResult.data?.csrfToken || "";
      const csrfCookies = getSetCookieHeaders(csrfResponse.headers);
      setCookieHeaders.push(...csrfCookies);
      cookieHeader = mergeCookieHeader(cookieHeader, csrfCookies);
    }
    if (!csrfToken) return null;

    const refreshResponse = await fetch(`${backendUrl}/auth/refresh`, {
      method: "POST",
      headers: {
        Cookie: cookieHeader,
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: "{}",
      cache: "no-store",
    });
    if (!refreshResponse.ok) return null;
    const refreshResult = await refreshResponse.json().catch(() => ({}));
    const refreshCookies = getSetCookieHeaders(refreshResponse.headers);
    setCookieHeaders.push(...refreshCookies);
    cookieHeader = mergeCookieHeader(cookieHeader, refreshCookies);

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("cookie", cookieHeader);
    return {
      user: refreshResult.data?.user || null,
      requestHeaders,
      setCookieHeaders,
    };
  } catch {
    return null;
  }
};

const getAuthenticatedDashboardPath = async (request, refreshedUser = null) => {
  if (refreshedUser?.role) {
    return refreshedUser.role === "recruiter"
      ? refreshedUser.onboarding?.completed === true
        ? "/recruiter/dashboard"
        : "/recruiter/onboarding"
      : "/candidate/dashboard";
  }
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
    const user = result.data?.user;
    const role = user?.role;
    if (!role) return "";

    return role === "recruiter"
      ? user.onboarding?.completed === true
        ? "/recruiter/dashboard"
        : "/recruiter/onboarding"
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
  matcher:
    "/((?!api|_next/static|_next/image|images|favicon.ico|sitemap.xml|robots.txt).*)",
};

