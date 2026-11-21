import mongoose, { type Model, type Types } from "mongoose";

const { Schema, model, models } = mongoose;
import type { ContentStatus } from "../lib/validation/common.ts";
import type { PageSectionType } from "../lib/validation/pages.ts";
import {
  auditSchemaFields,
  baseSchemaOptions,
  seedKeyField,
  workflowStatusField,
  type AuditFields,
} from "./common.ts";

export interface PageSectionDoc extends AuditFields {
  seedKey?: string;
  pageId: Types.ObjectId;
  pageSlug: string;
  key: string;
  type: PageSectionType;
  title: string;
  content: unknown;
  design?: unknown;
  order: number;
  visible: boolean;
  status: ContentStatus;
  publishedAt?: Date | null;
}

const pageSectionSchema = new Schema<PageSectionDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    pageId: {
      type: Schema.Types.ObjectId,
      ref: "Page",
      required: true,
      index: true,
    },
    pageSlug: { type: String, required: true, trim: true },
    key: { type: String, required: true, trim: true },
    type: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    content: { type: Schema.Types.Mixed, default: null },
    design: { type: Schema.Types.Mixed, default: {} },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
    status: workflowStatusField,
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

pageSectionSchema.index({ pageSlug: 1, key: 1 }, { unique: true });
pageSectionSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
pageSectionSchema.index({ pageSlug: 1, order: 1 });
pageSectionSchema.index({ status: 1, visible: 1 });
pageSectionSchema.index({ deletedAt: 1 });

export const PageSectionModel: Model<PageSectionDoc> =
  models.PageSection ??
  model<PageSectionDoc>("PageSection", pageSectionSchema, "page_sections");
