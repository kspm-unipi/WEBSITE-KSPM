import mongoose, { type SchemaOptions, type Types } from "mongoose";

const { Schema } = mongoose;
import {
  adminRoles,
  contentStatuses,
  type ContentStatus,
} from "../lib/validation/common.ts";

export interface AuditFields {
  _id?: Types.ObjectId;
  createdBy?: Types.ObjectId | null;
  updatedBy?: Types.ObjectId | null;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SeoFields {
  title?: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
}

export const seoField = {
  title: { type: String, default: "" },
  description: { type: String, default: "" },
  image: { type: String, default: "" },
  noIndex: { type: Boolean, default: false },
};

export const baseSchemaOptions: SchemaOptions = {
  timestamps: true,
  versionKey: false,
  minimize: false,
};

export const auditSchemaFields = {
  createdBy: { type: Schema.Types.ObjectId, ref: "Admin", default: null },
  updatedBy: { type: Schema.Types.ObjectId, ref: "Admin", default: null },
  deletedAt: { type: Date, default: null },
};

export const seedKeyField = {
  type: String,
  default: undefined,
};

export const workflowStatusField = {
  type: String,
  enum: [...contentStatuses],
  default: "draft" as ContentStatus,
};

export const roleField = {
  type: String,
  enum: [...adminRoles],
  required: true,
};
