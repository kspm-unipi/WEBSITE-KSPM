import mongoose, { type Model } from "mongoose";

const { Schema, model, models } = mongoose;
import type { BannerPlacement } from "../lib/validation/content.ts";
import { bannerPlacements } from "../lib/validation/content.ts";
import type { ContentStatus } from "../lib/validation/common.ts";
import {
  auditSchemaFields,
  baseSchemaOptions,
  workflowStatusField,
  type AuditFields,
} from "./common.ts";

export interface BannerDoc extends AuditFields {
  title: string;
  image: string;
  mobileImage?: string;
  link?: string;
  placement: BannerPlacement;
  pageSlug?: string;
  startDate?: string;
  endDate?: string;
  order: number;
  active: boolean;
  status: ContentStatus;
  publishedAt?: Date | null;
}

const bannerSchema = new Schema<BannerDoc>(
  {
    ...auditSchemaFields,
    title: { type: String, required: true, trim: true },
    image: { type: String, required: true },
    mobileImage: { type: String, default: undefined },
    link: { type: String, default: "", trim: true },
    placement: {
      type: String,
      enum: [...bannerPlacements],
      required: true,
    },
    pageSlug: { type: String, default: undefined, trim: true },
    startDate: { type: String, default: undefined },
    endDate: { type: String, default: undefined },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    status: workflowStatusField,
    publishedAt: { type: Date, default: null },
  },
  baseSchemaOptions,
);

bannerSchema.index({ placement: 1, active: 1, order: 1 });
bannerSchema.index({ pageSlug: 1, placement: 1 });
bannerSchema.index({ status: 1 });
bannerSchema.index({ deletedAt: 1 });

export const BannerModel: Model<BannerDoc> =
  models.Banner ?? model<BannerDoc>("Banner", bannerSchema, "banners");
