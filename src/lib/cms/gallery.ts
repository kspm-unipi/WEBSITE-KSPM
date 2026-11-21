import "server-only";
import type { GalleryAlbum } from "@content/types";
import { galleryAlbums as fallbackAlbums } from "@content/04-GALLERY/gallery";
import { connectToDatabase } from "../mongodb";
import { hasNoDocuments } from "./fallback";
import { GalleryModel, type GalleryDoc } from "@/models/Gallery";

function toAlbum(doc: GalleryDoc): GalleryAlbum {
  return {
    id: doc.slug,
    title: doc.title,
    album: doc.album,
    date: doc.date,
    cover: doc.cover,
    description: doc.description ?? "",
    order: doc.order,
    images: (doc.images ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((image) => ({
        src: image.src,
        alt: image.alt,
        caption: image.caption,
        order: image.order,
      })),
  };
}

export async function getGalleryAlbums(): Promise<GalleryAlbum[]> {
  try {
    await connectToDatabase();
    const docs = await GalleryModel.find({
      deletedAt: null,
      status: "published",
    })
      .sort({ order: 1 })
      .lean<GalleryDoc[]>();

    if (docs.length > 0) return docs.map(toAlbum);
    if (!(await hasNoDocuments(GalleryModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackAlbums;
}
