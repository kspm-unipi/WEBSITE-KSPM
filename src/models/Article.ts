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

export interface ArticleDoc extends AuditFields {
  seedKey?: string;
  title: string;
  slug: string;
  category: string;
  thumbnail: string;
  date: string;
  excerpt: string;
  author: string;
  authorRole: string;
  readMinutes: number;
  content: string;
  tags?: string[];
  published: boolean;
  featured: boolean;
  status: ContentStatus;
  seo?: SeoFields;
  publishedAt?: Date | null;
}

const articleSchema = new Schema<ArticleDoc>(
  {
    ...auditSchemaFields,
    seedKey: seedKeyField,
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    thumbnail: { type: String, required: true },
    date: { type: String, required: true },
    excerpt: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    authorRole: { type: String, default: "", trim: true },
    readMinutes: { type: Number, required: true, min: 1 },
    content: { type: String, required: true },
    tags: { type: [String], default: [] },
    published: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    status: workflowStatusField,
    seo: { ...seoField },
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

articleSchema.index({ slug: 1 }, { unique: true });
articleSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
articleSchema.index({ status: 1, date: -1 });
articleSchema.index({ featured: 1, status: 1 });
articleSchema.index({ deletedAt: 1 });
articleSchema.index({ title: "text", excerpt: "text", author: "text" });
articleSchema.index({ tags: 1 });

export const ArticleModel: Model<ArticleDoc> =
  models.Article ?? model<ArticleDoc>("Article", articleSchema, "articles");
