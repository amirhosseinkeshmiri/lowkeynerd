import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const cookieName = process.env.NODE_ENV === "production" ? "__Host-lowkeynerd_session" : "lowkeynerd_session";
  if (!request.cookies.has(cookieName)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
