import mongoose, { type Model } from "mongoose";

const { Schema, model, models } = mongoose;
import type { PartnerCategory } from "../lib/validation/content.ts";
import { partnerCategories } from "../lib/validation/content.ts";
import type { ContentStatus } from "../lib/validation/common.ts";
import {
  auditSchemaFields,
  baseSchemaOptions,
  seedKeyField,
  workflowStatusField,
  type AuditFields,
} from "./common.ts";

export interface PartnerDoc extends AuditFields {
  seedKey?: string;
  slug: string;
  name: string;
  description: string;
  websiteUrl: string;
  category: PartnerCategory;
  logo: string;
  logoPublicId?: string;
  order: number;
  active: boolean;
  status: ContentStatus;
  publishedAt?: Date | null;
}

const partnerSchema = new Schema<PartnerDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    slug: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    websiteUrl: { type: String, default: "", trim: true },
    category: { type: String, enum: [...partnerCategories], required: true },
    logo: { type: String, default: "", trim: true },
    logoPublicId: { type: String, default: undefined, trim: true },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    status: workflowStatusField,
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

partnerSchema.index({ slug: 1 }, { unique: true });
partnerSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
partnerSchema.index({ status: 1, active: 1, order: 1 });
partnerSchema.index({ category: 1, order: 1 });
partnerSchema.index({ deletedAt: 1 });

export const PartnerModel: Model<PartnerDoc> =
  models.Partner ?? model<PartnerDoc>("Partner", partnerSchema, "partners");
