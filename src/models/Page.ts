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

export interface PageSeo {
  title?: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
}

export interface PageDoc extends AuditFields {
  seedKey?: string;
  slug: string;
  route: string;
  title: string;
  description: string;
  content: Record<string, unknown>;
  seo?: PageSeo;
  order: number;
  isSystem: boolean;
  status: ContentStatus;
  publishedAt?: Date | null;
}

const pageSchema = new Schema<PageDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    slug: { type: String, required: true, trim: true },
    route: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    content: { type: Schema.Types.Mixed, default: {} },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      image: { type: String, default: "" },
      noIndex: { type: Boolean, default: false },
    },
    order: { type: Number, default: 0 },
    isSystem: { type: Boolean, default: false },
    status: workflowStatusField,
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

pageSchema.index({ slug: 1 }, { unique: true });
pageSchema.index({ route: 1 }, { unique: true });
pageSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
pageSchema.index({ status: 1, order: 1 });
pageSchema.index({ deletedAt: 1 });

export const PageModel: Model<PageDoc> =
  models.Page ?? model<PageDoc>("Page", pageSchema, "pages");
