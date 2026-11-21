import "server-only";
import { connectToDatabase } from "../mongodb";
import { BannerModel, type BannerDoc } from "@/models/Banner";
import type { BannerPlacement } from "../validation/content.ts";

export interface ActiveBanner {
  id: string;
  title: string;
  image: string;
  mobileImage?: string;
  link?: string;
  placement: BannerPlacement;
  pageSlug?: string;
  order: number;
}

export async function getActiveBanners(
  placement: BannerPlacement,
  options: { pageSlug?: string } = {},
): Promise<ActiveBanner[]> {
  try {
    await connectToDatabase();
    const today = new Date().toISOString().slice(0, 10);
    const filter: Record<string, unknown> = {
      deletedAt: null,
      status: "published",
      active: true,
      placement,
      $and: [
        { $or: [{ startDate: { $exists: false } }, { startDate: null }, { startDate: "" }, { startDate: { $lte: today } }] },
        { $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: "" }, { endDate: { $gte: today } }] },
      ],
    };
    if (options.pageSlug) filter.pageSlug = options.pageSlug;

    const docs = await BannerModel.find(filter)
      .sort({ order: 1 })
      .lean<(BannerDoc & { _id: unknown })[]>();

    return docs.map((doc) => ({
      id: String(doc._id),
      title: doc.title,
      image: doc.image,
      mobileImage: doc.mobileImage || undefined,
      link: doc.link || undefined,
      placement: doc.placement,
      pageSlug: doc.pageSlug || undefined,
      order: doc.order,
    }));
  } catch {
    return [];
  }
}
