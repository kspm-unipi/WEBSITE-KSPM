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

export interface GalleryImageDoc {
  src: string;
  alt: string;
  caption: string;
  order: number;
}

export interface GalleryDoc extends AuditFields {
  seedKey?: string;
  slug: string;
  title: string;
  album: string;
  date: string;
  cover: string;
  description: string;
  images: GalleryImageDoc[];
  order: number;
  status: ContentStatus;
  seo?: SeoFields;
  publishedAt?: Date | null;
}

const galleryImageSchema = new Schema<GalleryImageDoc>(
  {
    src: { type: String, required: true },
    alt: { type: String, default: "", trim: true },
    caption: { type: String, default: "", trim: true },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const gallerySchema = new Schema<GalleryDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    slug: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    album: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    cover: { type: String, required: true },
    description: { type: String, default: "", trim: true },
    images: { type: [galleryImageSchema], default: [] },
    order: { type: Number, default: 0 },
    status: workflowStatusField,
    seo: { ...seoField },
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

gallerySchema.index({ slug: 1 }, { unique: true });
gallerySchema.index({ seedKey: 1 }, { unique: true, sparse: true });
gallerySchema.index({ album: 1, order: 1 });
gallerySchema.index({ status: 1, date: -1 });
gallerySchema.index({ deletedAt: 1 });

export const GalleryModel: Model<GalleryDoc> =
  models.Gallery ?? model<GalleryDoc>("Gallery", gallerySchema, "galleries");
