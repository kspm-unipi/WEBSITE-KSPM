import type { NextAuthConfig } from "next-auth";
import type { AdminRole } from "@/lib/validation/common";

const secureCookies = process.env.NODE_ENV === "production";

/**
 * Konfigurasi dasar yang aman untuk Edge (dipakai middleware).
 * Provider kredensial dan akses database ada di src/auth.ts (Node runtime).
 */
export const authConfig = {
  trustHost: true,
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
