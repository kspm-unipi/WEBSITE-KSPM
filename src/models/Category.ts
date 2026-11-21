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

export interface CategoryDoc extends AuditFields {
  seedKey?: string;
  name: string;
  slug: string;
  description: string;
  order: number;
  status: ContentStatus;
}

const categorySchema = new Schema<CategoryDoc>(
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

categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ seedKey: 1 }, { unique: true, sparse: true });
categorySchema.index({ order: 1 });
categorySchema.index({ deletedAt: 1 });

export const CategoryModel: Model<CategoryDoc> =
  models.Category ?? model<CategoryDoc>("Category", categorySchema, "categories");
