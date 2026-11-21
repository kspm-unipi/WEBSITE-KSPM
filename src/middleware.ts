import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

const publicAdminPaths = new Set([
  "/admin/login",
  "/admin/lupa-password",
  "/admin/reset-password",
]);

export default auth((request) => {
  const { nextUrl } = request;
  const pathname = nextUrl.pathname;
  const isLoggedIn = Boolean(request.auth?.user);
  const isAdminApi = pathname.startsWith("/api/admin");

  if (isAdminApi && !isLoggedIn) {
    return NextResponse.json(
      { ok: false, error: "Sesi tidak valid. Silakan login kembali." },
      { status: 401 },
    );
  }

  if (pathname.startsWith("/admin")) {
    const isPublic = publicAdminPaths.has(pathname);

    if (!isLoggedIn && !isPublic) {
      const loginUrl = new URL("/admin/login", nextUrl);
      loginUrl.searchParams.set(
        "callbackUrl",
        `${pathname}${nextUrl.search ?? ""}`,
      );
      return NextResponse.redirect(loginUrl);
    }

    if (isLoggedIn && pathname === "/admin/login") {
      return NextResponse.redirect(new URL("/admin", nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
