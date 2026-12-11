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

export interface StatDoc {
  value: number;
  suffix?: string;
  label: string;
}

export interface SiteSettingsDoc extends AuditFields {
  seedKey?: string;
  key: "global";
  organizationName: string;
  shortName: string;
  fullName: string;
  university: string;
  tagline: string;
  period: string;
  logo: string;
  email: string;
  whatsapp: string;
  whatsappDisplay: string;
  whatsappGroup: string;
  instagram: string;
  instagramHandle: string;
  address: string;
  addressShort: string;
  mapsUrl: string;
  officeHours: string;
  stats: StatDoc[];
  footer: {
    description: string;
    copyright: string;
    credit: string;
  };
  labels: Record<string, string>;
  cta: Record<string, unknown>;
  seo: Record<string, unknown>;
  integrations?: Record<string, unknown>;
  status: ContentStatus;
}

const statSchema = new Schema<StatDoc>(
  {
    value: { type: Number, required: true },
    suffix: { type: String, default: "" },
    label: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const siteSettingsSchema = new Schema<SiteSettingsDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    key: { type: String, required: true, default: "global" },
    organizationName: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    university: { type: String, required: true, trim: true },
    tagline: { type: String, required: true, trim: true },
    period: { type: String, required: true, trim: true },
    logo: { type: String, required: true },
    email: { type: String, required: true, trim: true },
    whatsapp: { type: String, required: true, trim: true },
    whatsappDisplay: { type: String, required: true, trim: true },
    whatsappGroup: { type: String, default: "" },
    instagram: { type: String, required: true, trim: true },
    instagramHandle: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    addressShort: { type: String, required: true, trim: true },
    mapsUrl: { type: String, required: true, trim: true },
    officeHours: { type: String, required: true, trim: true },
    stats: { type: [statSchema], default: [] },
    footer: {
      description: { type: String, required: true },
      copyright: { type: String, required: true },
      credit: { type: String, required: true },
    },
    labels: { type: Schema.Types.Mixed, default: {} },
    cta: { type: Schema.Types.Mixed, default: {} },
    seo: { type: Schema.Types.Mixed, default: {} },
    // Kredensial integrasi disimpan terenkripsi (lihat lib/crypto/secret-box).
    integrations: { type: Schema.Types.Mixed, default: {} },
    status: { ...workflowStatusField, default: "published" },
  },
  baseSchemaOptions,
);

siteSettingsSchema.index({ key: 1 }, { unique: true });
siteSettingsSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
siteSettingsSchema.index({ deletedAt: 1 });

export const SiteSettingsModel: Model<SiteSettingsDoc> =
  models.SiteSettings ??
  model<SiteSettingsDoc>("SiteSettings", siteSettingsSchema, "site_settings");
