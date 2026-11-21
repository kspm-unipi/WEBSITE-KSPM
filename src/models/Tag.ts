import mongoose, { type Model } from "mongoose";

const { Schema, model, models } = mongoose;
import type { ContentStatus } from "../lib/validation/common.ts";
import {
  auditSchemaFields,
  baseSchemaOptions,
  seedKeyField,
  workflowStatusField,
  type AuditFields,
} from "./common.ts";

export interface TagDoc extends AuditFields {
  seedKey?: string;
  name: string;
  slug: string;
  description: string;
  order: number;
  status: ContentStatus;
}

const tagSchema = new Schema<TagDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    order: { type: Number, default: 0 },
    status: workflowStatusField,
  },
  baseSchemaOptions,
);

tagSchema.index({ slug: 1 }, { unique: true });
tagSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
tagSchema.index({ order: 1 });
tagSchema.index({ deletedAt: 1 });

export const TagModel: Model<TagDoc> =
  models.Tag ?? model<TagDoc>("Tag", tagSchema, "tags");
