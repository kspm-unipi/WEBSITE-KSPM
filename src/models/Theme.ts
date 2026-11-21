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

export interface ThemeDoc extends AuditFields {
  seedKey?: string;
  key: string;
  name: string;
  description: string;
  colors: Record<string, unknown>;
  fonts: Record<string, string>;
  radius: Record<string, string>;
  shadows: Record<string, string>;
  active: boolean;
  status: ContentStatus;
}

const themeSchema = new Schema<ThemeDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    key: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    colors: { type: Schema.Types.Mixed, default: {} },
    fonts: { type: Schema.Types.Mixed, default: {} },
    radius: { type: Schema.Types.Mixed, default: {} },
    shadows: { type: Schema.Types.Mixed, default: {} },
    active: { type: Boolean, default: false },
    status: workflowStatusField,
  },
  baseSchemaOptions,
);

themeSchema.index({ key: 1 }, { unique: true });
themeSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
themeSchema.index({ active: 1 });
themeSchema.index({ deletedAt: 1 });

export const ThemeModel: Model<ThemeDoc> =
  models.Theme ?? model<ThemeDoc>("Theme", themeSchema, "themes");
