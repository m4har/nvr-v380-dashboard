import { NextRequest, NextResponse } from "next/server";

const publicExact = new Set(["/", "/login"]);
const publicPrefix = ["/marketing/", "/api/auth", "/api/hooks", "/_next"];

function isPublic(pathname: string) {
  if (publicExact.has(pathname)) return true;
  if (pathname === "/favicon.ico") return true;
  return publicPrefix.some((p) => pathname.startsWith(p));
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isPublic(pathname)) {
    const session =
      req.cookies.get("better-auth.session_token") ??
      req.cookies.get("__Secure-better-auth.session_token");
    if (session && pathname === "/login") {
      return NextResponse.redirect(new URL("/live", req.url));
    }
    return NextResponse.next();
  }
  const session =
    req.cookies.get("better-auth.session_token") ??
    req.cookies.get("__Secure-better-auth.session_token");
  if (!session) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
