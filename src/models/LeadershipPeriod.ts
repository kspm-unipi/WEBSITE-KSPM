import mongoose, { type Model } from "mongoose";

const { Schema, model, models } = mongoose;
import {
  auditSchemaFields,
  baseSchemaOptions,
  seedKeyField,
  type AuditFields,
} from "./common.ts";

export interface LeadershipPeriodDoc extends AuditFields {
  seedKey?: string;
  label: string;
  order: number;
  active: boolean;
  /** Status publikasi ke halaman publik; data lama tanpa field ini dianggap terbit. */
  published: boolean;
  note: string;
}

const leadershipPeriodSchema = new Schema<LeadershipPeriodDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    label: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    note: { type: String, default: "", trim: true },
  },
  baseSchemaOptions,
);

leadershipPeriodSchema.index({ deletedAt: 1, order: 1 });
leadershipPeriodSchema.index({ label: 1 });

export const LeadershipPeriodModel: Model<LeadershipPeriodDoc> =
  models.LeadershipPeriod ??
  model<LeadershipPeriodDoc>(
    "LeadershipPeriod",
    leadershipPeriodSchema,
    "leadership_periods",
  );
