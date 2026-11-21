import type { DefaultSession } from "next-auth";
import type { AdminRole } from "@/lib/validation/common";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AdminRole;
      tokenVersion: number;
    } & DefaultSession["user"];
  }

  interface User {
    role: AdminRole;
    tokenVersion: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: AdminRole;
    tokenVersion?: number;
  }
}
