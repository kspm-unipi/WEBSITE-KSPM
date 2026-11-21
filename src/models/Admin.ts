import mongoose, { type Model } from "mongoose";

const { Schema, model, models } = mongoose;
import type { AdminRole, ContentStatus } from "../lib/validation/common.ts";
import {
  auditSchemaFields,
  baseSchemaOptions,
  roleField,
  seedKeyField,
  workflowStatusField,
  type AuditFields,
} from "./common.ts";

export interface AdminDoc extends AuditFields {
  seedKey?: string;
  name: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: Date | null;
  avatar?: string;
  status: ContentStatus;
  tokenVersion: number;
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: Date | null;
}

const adminSchema = new Schema<AdminDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { ...roleField, default: "viewer" },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
    avatar: { type: String, default: "" },
    status: { ...workflowStatusField, default: "published" },
    tokenVersion: { type: Number, default: 0 },
    resetTokenHash: { type: String, default: null, select: false },
    resetTokenExpiresAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

adminSchema.index({ email: 1 }, { unique: true });
adminSchema.index({ role: 1, isActive: 1 });
adminSchema.index({ deletedAt: 1 });

export const AdminModel: Model<AdminDoc> =
  models.Admin ?? model<AdminDoc>("Admin", adminSchema, "admins");
