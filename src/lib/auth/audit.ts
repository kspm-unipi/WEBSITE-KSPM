import "server-only";
import mongoose from "mongoose";
import { ActivityLogModel } from "@/models/ActivityLog";
import { connectToDatabase } from "@/lib/mongodb";
import type { ActivityAction } from "@/lib/validation/admin";
import type { AdminRole } from "@/lib/validation/common";
import { getClientIp, getUserAgent } from "./request";

const sensitiveKeyPattern =
  /pass(word)?|token|secret|hash|authorization|cookie|uri|apikey|api_key/i;

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "number"
  ) {
    return value;
  }
  if (typeof value === "string") return value.slice(0, 500);
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};

    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (sensitiveKeyPattern.test(key)) continue;
      const sanitized = sanitizeValue(item, depth + 1);
      if (sanitized !== undefined) output[key] = sanitized;
    }

    return output;
  }

  return undefined;
}

export function sanitizeMetadata(
  metadata: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!metadata) return {};
  const sanitized = sanitizeValue(metadata);
  return typeof sanitized === "object" && sanitized !== null
    ? (sanitized as Record<string, unknown>)
    : {};
}

export interface ActivityActor {
  id: string;
  name: string;
  role: AdminRole;
}

export interface LogActivityInput {
  actor?: ActivityActor | null;
  actorName?: string;
  actorRole?: AdminRole;
  action: ActivityAction;
  entityType: string;
  entityId?: string;
  description: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  request?: Request;
}

/** Audit log tidak boleh menggagalkan aksi utama. */
export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    await connectToDatabase();

    await ActivityLogModel.create({
      actorId: input.actor
        ? new mongoose.Types.ObjectId(input.actor.id)
        : null,
      actorName: input.actor?.name ?? input.actorName ?? "Sistem",
      actorRole: input.actor?.role ?? input.actorRole ?? "viewer",
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? "",
      description: input.description.slice(0, 600),
      metadata: sanitizeMetadata(input.metadata),
      ip: input.ip ?? getClientIp(input.request),
      userAgent: input.userAgent ?? getUserAgent(input.request),
    });
  } catch {
    console.warn("[audit] gagal mencatat aktivitas.");
  }
}
