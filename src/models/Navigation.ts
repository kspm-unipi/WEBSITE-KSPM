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

export interface NavigationChildDoc {
  label: string;
  href: string;
  order: number;
  visible: boolean;
}

export interface NavigationItemDoc extends NavigationChildDoc {
  children?: NavigationChildDoc[];
}

export interface NavigationCtaDoc {
  label: string;
  href: string;
  visible: boolean;
}

export interface NavigationDoc extends AuditFields {
  seedKey?: string;
  key: "main";
  items: NavigationItemDoc[];
  cta: NavigationCtaDoc;
  status: ContentStatus;
}

const navigationChildSchema = new Schema<NavigationChildDoc>(
  {
    label: { type: String, required: true, trim: true },
    href: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  { _id: false },
);

const navigationItemSchema = new Schema<NavigationItemDoc>(
  {
    label: { type: String, required: true, trim: true },
    href: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
    children: { type: [navigationChildSchema], default: [] },
  },
  { _id: false },
);

const navigationSchema = new Schema<NavigationDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    key: { type: String, required: true, default: "main" },
    items: { type: [navigationItemSchema], default: [] },
    cta: {
      label: { type: String, required: true, trim: true },
      href: { type: String, required: true, trim: true },
      visible: { type: Boolean, default: true },
    },
    status: workflowStatusField,
  },
  baseSchemaOptions,
);

navigationSchema.index({ key: 1 }, { unique: true });
navigationSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
navigationSchema.index({ deletedAt: 1 });

export const NavigationModel: Model<NavigationDoc> =
  models.Navigation ??
  model<NavigationDoc>("Navigation", navigationSchema, "navigation");
