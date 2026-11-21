import "server-only";
import { ActivityLogModel } from "@/models/ActivityLog";
import { connectToDatabase } from "@/lib/mongodb";
import { logActivity } from "./audit";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES_PER_EMAIL = 5;
const MAX_FAILURES_PER_IP = 25;

export interface RateLimitResult {
  blocked: boolean;
  retryAfterSeconds: number;
}

export async function checkLoginRateLimit({
  email,
  ip,
}: {
  email: string;
  ip: string;
}): Promise<RateLimitResult> {
  await connectToDatabase();

  const since = new Date(Date.now() - WINDOW_MS);

  const [emailFailures, ipFailures] = await Promise.all([
    ActivityLogModel.countDocuments({
      action: "login_failed",
      entityType: "auth",
      entityId: email,
      createdAt: { $gte: since },
    }),
    ip
      ? ActivityLogModel.countDocuments({
          action: "login_failed",
          ip,
          createdAt: { $gte: since },
        })
      : Promise.resolve(0),
  ]);

  const blocked =
    emailFailures >= MAX_FAILURES_PER_EMAIL || ipFailures >= MAX_FAILURES_PER_IP;

  return {
    blocked,
    retryAfterSeconds: blocked ? Math.ceil(WINDOW_MS / 1000) : 0,
  };
}

export async function recordLoginFailure({
  email,
  ip,
  userAgent,
  request,
  reason,
}: {
  email: string;
  ip: string;
  userAgent?: string;
  request?: Request;
  reason: "invalid" | "inactive" | "blocked";
}): Promise<void> {
  await logActivity({
    actor: null,
    actorName: email,
    actorRole: "viewer",
    action: reason === "blocked" ? "login_blocked" : "login_failed",
    entityType: "auth",
    entityId: email,
    description:
      reason === "blocked"
        ? "Percobaan login diblokir sementara karena terlalu banyak kegagalan."
        : "Percobaan login gagal.",
    metadata: { email, ip, userAgent, reason },
    request,
  });
}
