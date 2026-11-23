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

export interface LeadershipDoc extends AuditFields {
  seedKey?: string;
  slug: string;
  name: string;
  role: string;
  division: string;
  photo: string;
  period: string;
  /** Relasi opsional ke registri periode; data lama tetap memakai label. */
  periodId?: mongoose.Types.ObjectId | null;
  order: number;
  bio: string;
  instagram?: string;
  status: ContentStatus;
  seo?: SeoFields;
  publishedAt?: Date | null;
}

const leadershipSchema = new Schema<LeadershipDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    slug: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    division: { type: String, required: true, trim: true },
    photo: { type: String, required: true },
    period: { type: String, required: true, trim: true },
    periodId: { type: Schema.Types.ObjectId, ref: "LeadershipPeriod", default: null },
    order: { type: Number, default: 0 },
    bio: { type: String, default: "", trim: true },
    instagram: { type: String, default: "", trim: true },
    status: workflowStatusField,
    seo: { ...seoField },
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

leadershipSchema.index({ slug: 1 }, { unique: true });
leadershipSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
leadershipSchema.index({ division: 1, order: 1 });
leadershipSchema.index({ status: 1, order: 1 });
leadershipSchema.index({ periodId: 1, order: 1 });
leadershipSchema.index({ deletedAt: 1 });

export const LeadershipModel: Model<LeadershipDoc> =
  models.Leadership ??
  model<LeadershipDoc>("Leadership", leadershipSchema, "leadership");
