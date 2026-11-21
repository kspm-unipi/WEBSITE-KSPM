import type { NextAuthConfig } from "next-auth";
import type { AdminRole } from "@/lib/validation/common";

/**
 * Nilai NEXTAUTH_URL yang tersalin dari .env.local (localhost) akan membuat
 * NextAuth menulis ulang origin request sehingga redirect di production
 * mengarah ke localhost. Abaikan URL lokal saat berjalan di production agar
 * host diambil dari request (trustHost).
 */
function dropLocalhostAuthUrl() {
  if (process.env.NODE_ENV !== "production") return;

  for (const key of ["AUTH_URL", "NEXTAUTH_URL"] as const) {
    const value = process.env[key]?.trim();
    if (!value) continue;

    try {
      const { hostname } = new URL(value);
      if (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "::1" ||
        hostname === "[::1]"
      ) {
        delete process.env[key];
      }
    } catch {
      delete process.env[key];
    }
  }
}

dropLocalhostAuthUrl();

const secureCookies = process.env.NODE_ENV === "production";
const authSecret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;

/**
 * Konfigurasi dasar yang aman untuk Edge (dipakai middleware).
 * Provider kredensial dan akses database ada di src/auth.ts (Node runtime).
 */
export const authConfig = {
  trustHost: true,
  secret: authSecret,
  pages: {
    signIn: "/admin/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8,
    updateAge: 60 * 30,
  },
  cookies: {
    sessionToken: {
      name: secureCookies ? "__Secure-authjs.session-token" : "authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax" as const,
        path: "/",
        secure: secureCookies,
      },
    },
    callbackUrl: {
      name: secureCookies ? "__Secure-authjs.callback-url" : "authjs.callback-url",
      options: {
        httpOnly: true,
        sameSite: "lax" as const,
        path: "/",
        secure: secureCookies,
      },
    },
    csrfToken: {
      name: secureCookies ? "__Host-authjs.csrf-token" : "authjs.csrf-token",
      options: {
        httpOnly: true,
        sameSite: "lax" as const,
        path: "/",
        secure: secureCookies,
      },
    },
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user.role as AdminRole | undefined) ?? "viewer";
        token.tokenVersion = user.tokenVersion ?? 0;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? "");
        session.user.role = (token.role as AdminRole | undefined) ?? "viewer";
        session.user.tokenVersion = Number(token.tokenVersion ?? 0);
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
