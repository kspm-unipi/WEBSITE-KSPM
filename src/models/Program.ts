import mongoose, { type Model } from "mongoose";

const { Schema, model, models } = mongoose;
import type { ContentStatus } from "../lib/validation/common.ts";
import {
  auditSchemaFields,
  baseSchemaOptions,
  seoField,
  seedKeyField,
  workflowStatusField,
  type AuditFields,
  type SeoFields,
} from "./common.ts";

export interface ProgramDoc extends AuditFields {
  seedKey?: string;
  slug: string;
  title: string;
  description: string;
  longDescription: string;
  image: string;
  category: string;
  visible: boolean;
  order: number;
  highlights: string[];
  schedule: string;
  status: ContentStatus;
  seo?: SeoFields;
  publishedAt?: Date | null;
}

const programSchema = new Schema<ProgramDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    slug: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    longDescription: { type: String, required: true, trim: true },
    image: { type: String, required: true },
    category: { type: String, required: true, trim: true },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    highlights: { type: [String], default: [] },
    schedule: { type: String, default: "", trim: true },
    status: workflowStatusField,
    seo: { ...seoField },
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

programSchema.index({ slug: 1 }, { unique: true });
programSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
programSchema.index({ visible: 1, order: 1 });
programSchema.index({ category: 1, order: 1 });
programSchema.index({ status: 1 });
programSchema.index({ deletedAt: 1 });

export const ProgramModel: Model<ProgramDoc> =
  models.Program ?? model<ProgramDoc>("Program", programSchema, "programs");
