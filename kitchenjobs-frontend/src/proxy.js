import { NextResponse } from "next/server";
import { isPrettyJobFilterPath } from "@/lib/jobFilterUrl";

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    return redirectAuthenticatedHomepage(request);
  }

  if (!isPrettyJobFilterPath(pathname)) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/jobs";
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
  matcher: ["/", "/jobs/:path*"],
};
