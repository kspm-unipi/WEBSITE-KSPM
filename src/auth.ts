import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { connectToDatabase } from "@/lib/mongodb";
import { AdminModel, type AdminDoc } from "@/models/Admin";
import { verifyPassword } from "@/lib/auth/password";
import {
  checkLoginRateLimit,
  recordLoginFailure,
} from "@/lib/auth/rate-limit";
import { logActivity } from "@/lib/auth/audit";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import type { AdminRole } from "@/lib/validation/common";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(72),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const ip = getClientIp(request);
        const userAgent = getUserAgent(request);

        try {
          await connectToDatabase();

          const limit = await checkLoginRateLimit({ email, ip });

          if (limit.blocked) {
            await recordLoginFailure({
              email,
              ip,
              userAgent,
              request,
              reason: "blocked",
            });
            return null;
          }

          const admin = await AdminModel.findOne({
            email,
            deletedAt: null,
          })
            .select("+passwordHash")
            .lean<AdminDoc>();

          if (!admin) {
            await new Promise((resolve) => setTimeout(resolve, 150));
            await recordLoginFailure({
              email,
              ip,
              userAgent,
              request,
              reason: "invalid",
            });
            return null;
          }

          const passwordValid = await verifyPassword(
            password,
            admin.passwordHash ?? "",
          );

          if (!passwordValid) {
            await recordLoginFailure({
              email,
              ip,
              userAgent,
              request,
              reason: "invalid",
            });
            return null;
          }

          if (!admin.isActive || admin.status !== "published") {
            await recordLoginFailure({
              email,
              ip,
              userAgent,
              request,
              reason: "inactive",
            });
            return null;
          }

          await AdminModel.updateOne(
            { _id: admin._id },
            { $set: { lastLoginAt: new Date() } },
          );

          await logActivity({
            actor: {
              id: String(admin._id),
              name: admin.name,
              role: admin.role,
            },
            action: "login",
            entityType: "auth",
            entityId: admin.email,
            description: `Login berhasil sebagai ${admin.role}.`,
            metadata: { email: admin.email, ip },
            request,
          });

          return {
            id: String(admin._id),
            name: admin.name,
            email: admin.email,
            role: admin.role,
            tokenVersion: admin.tokenVersion ?? 0,
          };
        } catch (error) {
          console.error(
            "[auth] login gagal diproses:",
            error instanceof Error ? error.message : "unknown",
          );
          return null;
        }
      },
    }),
  ],
  events: {
    async signOut(message) {
      const token = (
        message as {
          token?: {
            id?: string;
            name?: string | null;
            email?: string | null;
            role?: string;
          };
        }
      ).token;

      if (!token?.id) return;

      await logActivity({
        actor: {
          id: token.id,
          name: token.name ?? "Admin",
          role: (token.role as AdminRole | undefined) ?? "viewer",
        },
        action: "logout",
        entityType: "auth",
        entityId: token.email ?? "",
        description: "Logout dari dashboard.",
      });
    },
  },
});
