import { NextResponse } from "next/server";
import { isPrettyJobFilterPath } from "@/lib/jobFilterUrl";
import { isPrivateSeoPath } from "@/lib/publicSeoPolicy";
import { isPrettyInternshipFilterPath } from "@/lib/internshipFilterUrl";
import { isValidOpportunityDetailSlug } from "@/lib/opportunityUrl";
import { createContentSecurityPolicy } from "@/lib/contentSecurityPolicy.mjs";
import { assertFrontendRuntimeConfiguration } from "@/lib/frontendRuntimeConfig.mjs";
import { resolveLocalizedOpportunityRoute } from "@/lib/localizedOpportunityRoute";
import { createInternalRewriteUrl } from "@/lib/internalRewriteUrl";
import { accessTokenNeedsRefresh } from "@/lib/sessionExpiry";
import { isCandidateAllowedPath } from "@/lib/candidateNavigation";
import { resolvePreference } from "@/i18n/resolvePreference";
import { isLiveLocale } from "@/i18n/localeRegistry";
import {
  CANDIDATE_LOCALE_COOKIE,
  CANDIDATE_LOCALE_PATTERN,
  getCandidateLocaleFromPathname,
  isLocalizedExperiencePath,
  isLocalizedPublicOpportunityPath,
  localizeCandidatePath,
  localizeExperiencePath,
  normalizeCandidateLocale,
  stripExperienceLocale,
} from "@/lib/candidateLocale";

let runtimeConfigurationValidated = false;
const requestRefreshes = new Map();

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
    const publicPath = stripExperienceLocale(pathname);
    const isFilteredListing = isPrettyJobFilterPath(publicPath) || isPrettyInternshipFilterPath(publicPath);
    const isListingPage = publicPath === "/jobs" || publicPath === "/internships" || publicPath === "/companies" || isFilteredListing;
    const hasUtilityQuery = [...request.nextUrl.searchParams.keys()].some(
      (key) => key !== "prettyPath"
    );
    if (isPrivateSeoPath(pathname)) {
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
    } else if (isListingPage && (hasUtilityQuery || isFilteredListing)) {
      response.headers.set("X-Robots-Tag", "noindex, follow");
    }
    if (isListingPage) {
      const siteBase = String(
        process.env.NEXT_PUBLIC_SITE_URL || "https://kitchenjobs.in"
      ).replace(/\/$/, "");
      const localePrefix = getCandidateLocaleFromPathname(pathname);
      const listingPath = publicPath.startsWith("/internships") ? "/internships" : publicPath.startsWith("/companies") ? "/companies" : "/jobs";
      response.headers.set("Link", `<${siteBase}/${localePrefix || "en"}${listingPath}>; rel="canonical"`);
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
  const notFound = () => {
    const url = createInternalRewriteUrl(request.nextUrl);
    url.pathname = "/__not-found";
    return secure(NextResponse.rewrite(url));
  };

  const candidateLocale = getCandidateLocaleFromPathname(pathname);
  // Apply the same navigation policy before either localized or legacy routing.
  // The API and server layouts remain responsible for actual authorization.
  const policyPath = stripExperienceLocale(pathname);
  const requestUserRole = getRequestUserRole(request, refreshedSession?.user);
  const explicitLocale = request.cookies.get("kj_locale_explicit")?.value;
  const cookieLocale = request.cookies.get(CANDIDATE_LOCALE_COOKIE)?.value;
  let accountLocale;
  if (!candidateLocale && !isLiveLocale(explicitLocale) && requestUserRole === "candidate") {
    const backendUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");
    if (backendUrl) {
      try {
        const response = await fetch(`${backendUrl}/candidate/me`, {
          headers: { Cookie: refreshedSession?.cookieHeader || request.headers.get("cookie") || "" },
          cache: "no-store", signal: AbortSignal.timeout(2500),
        });
        if (response.ok) accountLocale = (await response.json()).data?.candidate?.settings?.uiLanguage;
      } catch { /* Authentication and data availability are handled by the page, not locale selection. */ }
    }
  }
  const preferredLocale = resolvePreference({route:candidateLocale, explicit:explicitLocale, cookie:cookieLocale, account:accountLocale});
  if (["/", "/login", "/register", "/recruiter", "/recruiter/register"].includes(policyPath)) {
    const dashboardPath = await getAuthenticatedDashboardPath(request, refreshedSession?.user);
    if (dashboardPath) return redirect(localizeExperiencePath(dashboardPath, preferredLocale));
  }
  if (requestUserRole === "candidate" && !isCandidateAllowedPath(policyPath) && !/^\/hinglish(?:\/|$)/i.test(pathname)) {
    return redirect(localizeCandidatePath("/candidate/dashboard", candidateLocale || request.cookies.get(CANDIDATE_LOCALE_COOKIE)?.value));
  }
  const legacyLocaleMatch = pathname.match(/^\/hinglish(?=\/|$)/i);
  if (legacyLocaleMatch) {
    const url = request.nextUrl.clone();
    url.pathname = `/en${pathname.slice(legacyLocaleMatch[0].length)}` || "/en";
    const response = NextResponse.redirect(url);
    response.cookies.set("kj_locale_confirmation_required", "1", {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
    return secure(response);
  }

  if (/^\/candidate(?:\/|$)/.test(pathname)) {
    const locale = preferredLocale;
    const url = request.nextUrl.clone();
    url.pathname = localizeCandidatePath(pathname, locale);
    return secure(NextResponse.redirect(url));
  }

  if (pathname === "/" || isLocalizedExperiencePath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = localizeExperiencePath(pathname, preferredLocale);
    return secure(NextResponse.redirect(url));
  }

  if (
    candidateLocale &&
    (isLocalizedPublicOpportunityPath(pathname) || new RegExp(`^/(?:${CANDIDATE_LOCALE_PATTERN})/?$`).test(pathname))
  ) {
    const url = createInternalRewriteUrl(request.nextUrl);
    const localizedRoute = resolveLocalizedOpportunityRoute(pathname);
    url.pathname = localizeExperiencePath(localizedRoute.pathname, candidateLocale);
    if (localizedRoute.prettyPath) {
      url.searchParams.set("prettyPath", localizedRoute.prettyPath);
    }
    const localizedRequestHeaders = new Headers(refreshedSession?.requestHeaders || request.headers);
    localizedRequestHeaders.set("x-kj-locale", candidateLocale);
    localizedRequestHeaders.set("X-NEXT-INTL-LOCALE", candidateLocale);
    const response = localizedRoute.prettyPath
      ? NextResponse.rewrite(url, { request: { headers: localizedRequestHeaders } })
      : NextResponse.next({ request: { headers: localizedRequestHeaders } });
    response.cookies.set(CANDIDATE_LOCALE_COOKIE, candidateLocale, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
    return secure(response);
  }

  if (requestUserRole === "candidate" && !isCandidateAllowedPath(pathname)) {
    return redirect(
      localizeCandidatePath(
        "/candidate/dashboard",
        request.cookies.get(CANDIDATE_LOCALE_COOKIE)?.value
      )
    );
  }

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

  const url = createInternalRewriteUrl(request.nextUrl);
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

const performRequestSessionRefresh = async (request) => {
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

    return {
      user: refreshResult.data?.user || null,
      cookieHeader,
      setCookieHeaders,
    };
  } catch {
    return null;
  }
};

export const refreshRequestSession = async (request) => {
  const accessToken = request.cookies.get("kj_access_token")?.value || "";
  const refreshToken = request.cookies.get("kj_refresh_token")?.value || "";
  if (!accessTokenNeedsRefresh(accessToken) || !refreshToken) return null;

  if (requestRefreshes.has(refreshToken)) {
    const shared = await requestRefreshes.get(refreshToken);
    if (!shared) return null;
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("cookie", shared.cookieHeader);
    return { ...shared, requestHeaders };
  }

  if (requestRefreshes.size >= 100) {
    requestRefreshes.delete(requestRefreshes.keys().next().value);
  }
  const refresh = performRequestSessionRefresh(request);
  requestRefreshes.set(refreshToken, refresh);
  void refresh.finally(() => {
    setTimeout(() => {
      if (requestRefreshes.get(refreshToken) === refresh) {
        requestRefreshes.delete(refreshToken);
      }
    }, 2_000);
  });
  const result = await refresh;
  if (!result) return null;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("cookie", result.cookieHeader);
  return { ...result, requestHeaders };
};

const getAuthenticatedDashboardPath = async (request, refreshedUser = null) => {
  if (refreshedUser?.role) {
    return refreshedUser.role === "recruiter"
      ? refreshedUser.onboarding?.completed === true
        ? "/recruiter/dashboard"
        : "/recruiter/onboarding"
      : localizeCandidatePath(
          "/candidate/dashboard",
          request.cookies.get(CANDIDATE_LOCALE_COOKIE)?.value
        );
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
      : localizeCandidatePath(
          "/candidate/dashboard",
          request.cookies.get(CANDIDATE_LOCALE_COOKIE)?.value
        );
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
    if (decoded.role === "candidate") return "/en/candidate/dashboard";
    return "";
  } catch {
    return "";
  }
};

const getRequestUserRole = (request, refreshedUser = null) => {
  if (refreshedUser?.role) return refreshedUser.role;

  const token = request.cookies.get("kj_access_token")?.value || "";
  if (!token || accessTokenNeedsRefresh(token)) return "";

  try {
    const [, payload] = token.split(".");
    if (!payload) return "";
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64))?.role || "";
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
    "/((?!api|_next/static|_next/image|images|favicon.ico|manifest.webmanifest|sitemap.xml|sitemap-index.xml|image-sitemap.xml|video-sitemap.xml|feed.xml|rss.xml|llms.txt|humans.txt|\.well-known/security.txt|robots.txt).*)",
};

