import { NextResponse } from "next/server";
import { isPrettyJobFilterPath } from "@/lib/jobFilterUrl";

export function proxy(request) {
  const { pathname } = request.nextUrl;

  if (!isPrettyJobFilterPath(pathname)) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/jobs";
  url.searchParams.set("prettyPath", pathname);

  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/jobs/:path*"],
};
