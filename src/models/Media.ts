import mongoose, { type Model, type Types } from "mongoose";

const { Schema, model, models } = mongoose;
import type { ContentStatus } from "../lib/validation/common.ts";
import {
  auditSchemaFields,
  baseSchemaOptions,
  workflowStatusField,
  type AuditFields,
} from "./common.ts";

export interface MediaDoc extends AuditFields {
  filename: string;
  originalName: string;
  secureUrl: string;
  publicId: string;
  resourceType: "image" | "video" | "raw";
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  folder: string;
  alt: string;
  caption: string;
  uploadedBy?: Types.ObjectId | null;
  status: ContentStatus;
}

const mediaSchema = new Schema<MediaDoc>(
  {
    ...auditSchemaFields,
    filename: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    secureUrl: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
    resourceType: {
      type: String,
      enum: ["image", "video", "raw"],
      default: "image",
    },
    format: { type: String, required: true, trim: true },
    width: { type: Number, default: undefined },
    height: { type: Number, default: undefined },
    bytes: { type: Number, default: 0 },
    folder: { type: String, default: "", trim: true },
    alt: { type: String, default: "", trim: true },
    caption: { type: String, default: "", trim: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "Admin", default: null },
    status: { ...workflowStatusField, default: "published" },
  },
  baseSchemaOptions,
);

mediaSchema.index({ publicId: 1 }, { unique: true });
mediaSchema.index({ folder: 1, createdAt: -1 });
mediaSchema.index({ resourceType: 1, createdAt: -1 });
mediaSchema.index({ deletedAt: 1 });

export const MediaModel: Model<MediaDoc> =
  models.Media ?? model<MediaDoc>("Media", mediaSchema, "media");
