import "server-only";
import { connectToDatabase } from "@/lib/mongodb";
import { ActivityLogModel } from "@/models/ActivityLog";
import { activityQuerySchema, type ActivityAction, type ActivityQuery } from "@/lib/validation/admin";
import type { AdminRole } from "@/lib/validation/common";

export interface ActivityRow {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRole;
  action: ActivityAction;
  entityType: string;
  entityId: string;
  description: string;
  metadata: Record<string, unknown>;
  ip: string;
  createdAt: string;
}

export interface ActivityList {
  items: ActivityRow[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
  entityTypes: string[];
}

export interface ActivitySummary {
  today: number;
  last7Days: number;
  activeActors: number;
  failedLogins: number;
}

interface ActivityDocLean {
  _id?: unknown;
  actorId?: unknown;
  actorName?: string;
  actorRole?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  description?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  createdAt?: Date;
}

function serializeActivity(doc: ActivityDocLean): ActivityRow {
  return {
    id: String(doc._id ?? ""),
    actorId: doc.actorId ? String(doc.actorId) : "",
    actorName: doc.actorName ?? "Sistem",
    actorRole: (doc.actorRole ?? "viewer") as AdminRole,
    action: (doc.action ?? "update") as ActivityAction,
    entityType: doc.entityType ?? "",
    entityId: doc.entityId ?? "",
    description: doc.description ?? "",
    metadata: doc.metadata ?? {},
    ip: doc.ip ?? "",
    createdAt: doc.createdAt ? doc.createdAt.toISOString() : "",
  };
}

export async function listActivity(
  rawQuery: Record<string, string | undefined>,
  options?: { actorId?: string },
): Promise<ActivityList> {
  const query: ActivityQuery = activityQuerySchema.parse(rawQuery);
  await connectToDatabase();

  const filter: Record<string, unknown> = {};

  if (options?.actorId) filter.actorId = options.actorId;
  if (query.action !== "all") filter.action = query.action;
  if (query.entity) filter.entityType = query.entity;
  if (query.q) {
    const regex = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ actorName: regex }, { description: regex }, { entityId: regex }];
  }

  const skip = (query.page - 1) * query.perPage;

  const [docs, total, entityTypes] = await Promise.all([
    ActivityLogModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.perPage)
      .lean<ActivityDocLean[]>(),
    ActivityLogModel.countDocuments(filter),
    ActivityLogModel.distinct("entityType"),
  ]);

  return {
    items: docs.map(serializeActivity),
    total,
    page: query.page,
    perPage: query.perPage,
    pageCount: Math.max(1, Math.ceil(total / query.perPage)),
    entityTypes: (entityTypes as string[]).filter(Boolean).sort(),
  };
}

export async function getActivitySummary(): Promise<ActivitySummary> {
  await connectToDatabase();

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [today, last7Days, actors, failedLogins] = await Promise.all([
    ActivityLogModel.countDocuments({ createdAt: { $gte: startOfToday } }),
    ActivityLogModel.countDocuments({ createdAt: { $gte: startOfWeek } }),
    ActivityLogModel.distinct("actorId", {
      createdAt: { $gte: startOfMonth },
      actorId: { $ne: null },
    }),
    ActivityLogModel.countDocuments({
      action: "login_failed",
      createdAt: { $gte: startOfWeek },
    }),
  ]);

  return {
    today,
    last7Days,
    activeActors: actors.length,
    failedLogins,
  };
}
