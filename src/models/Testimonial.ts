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

export interface TestimonialDoc extends AuditFields {
  seedKey?: string;
  slug: string;
  quote: string;
  name: string;
  role: string;
  year: string;
  order: number;
  status: ContentStatus;
  seo?: SeoFields;
  publishedAt?: Date | null;
}

const testimonialSchema = new Schema<TestimonialDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    slug: { type: String, required: true, trim: true },
    quote: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    year: { type: String, default: "", trim: true },
    order: { type: Number, default: 0 },
    status: workflowStatusField,
    seo: { ...seoField },
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

testimonialSchema.index({ slug: 1 }, { unique: true });
testimonialSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
testimonialSchema.index({ status: 1, order: 1 });
testimonialSchema.index({ deletedAt: 1 });

export const TestimonialModel: Model<TestimonialDoc> =
  models.Testimonial ??
  model<TestimonialDoc>("Testimonial", testimonialSchema, "testimonials");
