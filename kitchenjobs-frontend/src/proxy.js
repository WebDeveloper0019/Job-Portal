import { NextResponse } from "next/server";
import { isPrettyJobFilterPath } from "@/lib/jobFilterUrl";
import { isPrettyInternshipFilterPath } from "@/lib/internshipFilterUrl";
import { isValidOpportunityDetailSlug } from "@/lib/opportunityUrl";

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    return redirectAuthenticatedHomepage(request);
  }

  const segments = pathname.split("/").filter(Boolean);
  if (
    segments.length === 2 &&
    segments[0] === "jobs" &&
    !isPrettyJobFilterPath(pathname) &&
    !isValidOpportunityDetailSlug(segments[1], "job")
  ) {
    return NextResponse.redirect(new URL("/jobs", request.url));
  }
  if (
    segments.length === 2 &&
    segments[0] === "internships" &&
    !isPrettyInternshipFilterPath(pathname) &&
    !isValidOpportunityDetailSlug(segments[1], "internship")
  ) {
    return NextResponse.redirect(new URL("/internships", request.url));
  }

  if (
    !isPrettyJobFilterPath(pathname) &&
    !isPrettyInternshipFilterPath(pathname)
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname.startsWith("/internships")
    ? "/internships"
    : "/jobs";
  url.searchParams.set("prettyPath", pathname);

  return NextResponse.rewrite(url);
}

const redirectAuthenticatedHomepage = async (request) => {
  const token = request.cookies.get("kj_access_token")?.value;
  const backendUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");

  if (!token || !backendUrl) return NextResponse.next();

  try {
    const response = await fetch(`${backendUrl}/auth/me`, {
      headers: {
        Cookie: request.headers.get("cookie") || "",
      },
      cache: "no-store",
    });
    if (!response.ok) return NextResponse.next();

    const result = await response.json();
    const role = result.data?.user?.role;
    if (!role) return NextResponse.next();

    return NextResponse.redirect(
      new URL(
        role === "recruiter"
          ? "/recruiter/dashboard"
          : "/candidate/dashboard",
        request.url
      )
    );
  } catch {
    return NextResponse.next();
  }
};

export const config = {
  matcher: ["/", "/jobs/:path*", "/internships/:path*"],
};
