import mongoose, { type Model, type Types } from "mongoose";

const { Schema, model, models } = mongoose;
import type { AdminRole } from "../lib/validation/common.ts";
import { activityActions } from "../lib/validation/admin.ts";
import { baseSchemaOptions } from "./common.ts";

export interface ActivityLogDoc {
  _id?: Types.ObjectId;
  actorId: Types.ObjectId | null;
  actorName: string;
  actorRole: AdminRole;
  action: (typeof activityActions)[number];
  entityType: string;
  entityId?: string;
  description: string;
  metadata: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const activityLogSchema = new Schema<ActivityLogDoc>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "Admin", default: null },
    actorName: { type: String, required: true, trim: true },
    actorRole: { type: String, required: true },
    action: { type: String, enum: [...activityActions], required: true },
    entityType: { type: String, required: true, trim: true },
    entityId: { type: String, default: "", trim: true },
    description: { type: String, required: true, trim: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "" },
  },
  baseSchemaOptions,
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ actorId: 1, createdAt: -1 });
activityLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });

export const ActivityLogModel: Model<ActivityLogDoc> =
  models.ActivityLog ??
  model<ActivityLogDoc>("ActivityLog", activityLogSchema, "activity_logs");
