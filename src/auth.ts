import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { connectToDatabase, describeMongoFailure } from "@/lib/mongodb";
import { describeMongoUriTarget, getMongoDbName } from "@/lib/mongodb-config";
import { AdminModel, type AdminDoc } from "@/models/Admin";
import { verifyPassword } from "@/lib/auth/password";
import {
  checkLoginRateLimit,
  recordLoginFailure,
} from "@/lib/auth/rate-limit";
import { logActivity } from "@/lib/auth/audit";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import type { AdminRole } from "@/lib/validation/common";

type LoginErrorCode =
  | "invalid_credentials"
  | "inactive_account"
  | "rate_limited"
  | "db_unavailable"
  | "db_dns"
  | "db_network"
  | "db_auth"
  | "db_authorization"
  | "server_config";

class LoginSignInError extends CredentialsSignin {
  constructor(code: LoginErrorCode) {
    super();
    this.code = code;
  }
}

/** Mask email untuk log server: hanya awal nama + domain. Bukan rahasia. */
function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email ? `${email.slice(0, 2)}***` : "(empty)";
  return `${name.slice(0, 1)}***@${domain}`;
}

let envLogged = false;

/** Log sekali per instance: hanya status ada/tidak, tanpa nilai rahasia. */
function logAuthEnvironment() {
  if (envLogged) return;
  envLogged = true;

  console.info("[auth] runtime config", {
    mongoUriSet: Boolean(process.env.MONGODB_URI?.trim()),
    secretSet: Boolean(
      process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim(),
    ),
    dbName: getMongoDbName(),
    mongoTarget: describeMongoUriTarget(process.env.MONGODB_URI),
    nodeEnv: process.env.NODE_ENV,
  });
}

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
        logAuthEnvironment();

        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          throw new LoginSignInError("invalid_credentials");
        }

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
            throw new LoginSignInError("rate_limited");
          }

          const admin = await AdminModel.findOne({
            email,
            deletedAt: null,
          })
            .select("+passwordHash")
            .lean<AdminDoc>();

          if (!admin) {
            // Jarak waktu kecil menyamakan profil waktu dengan kasus password
            // salah agar tidak membocorkan keberadaan akun lewat timing.
            await new Promise((resolve) => setTimeout(resolve, 150));
            console.warn("[auth] login ditolak", {
              reason: "account_not_found",
              email: maskEmail(email),
              dbName: getMongoDbName(),
            });
            await recordLoginFailure({
              email,
              ip,
              userAgent,
              request,
              reason: "invalid",
            });
            throw new LoginSignInError("invalid_credentials");
          }

          const passwordValid = await verifyPassword(
            password,
            admin.passwordHash ?? "",
          );

          if (!passwordValid) {
            console.warn("[auth] login ditolak", {
              reason: "password_mismatch",
              email: maskEmail(email),
              role: admin.role,
              hashFormatValid: String(admin.passwordHash ?? "").startsWith("$2"),
              dbName: getMongoDbName(),
            });
            await recordLoginFailure({
              email,
              ip,
              userAgent,
              request,
              reason: "invalid",
            });
            throw new LoginSignInError("invalid_credentials");
          }

          if (!admin.isActive || admin.status !== "published") {
            console.warn("[auth] login ditolak", {
              reason: "account_inactive",
              email: maskEmail(email),
              isActive: admin.isActive,
              status: admin.status,
              dbName: getMongoDbName(),
            });
            await recordLoginFailure({
              email,
              ip,
              userAgent,
              request,
              reason: "inactive",
            });
            throw new LoginSignInError("inactive_account");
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
          if (error instanceof CredentialsSignin) throw error;

          const failure = describeMongoFailure(error);
          console.error("[auth] login gagal diproses", {
            kind: failure.kind,
            name: failure.name,
            code: failure.code,
            labels: failure.labels.length ? failure.labels : undefined,
            hint: failure.hint,
            dbName: getMongoDbName(),
            mongoTarget: describeMongoUriTarget(process.env.MONGODB_URI),
          });

          const code: LoginErrorCode =
            failure.kind === "config"
              ? "server_config"
              : failure.kind === "dns"
                ? "db_dns"
                : failure.kind === "auth"
                  ? "db_auth"
                  : failure.kind === "authorization"
                    ? "db_authorization"
                    : failure.kind === "network" || failure.kind === "timeout"
                      ? "db_network"
                      : "db_unavailable";

          throw new LoginSignInError(code);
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
