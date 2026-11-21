import "server-only";
import { connectToDatabase } from "../mongodb";
import { MediaModel, type MediaDoc } from "@/models/Media";

export interface MediaItem {
  id: string;
  filename: string;
  originalName: string;
  secureUrl: string;
  publicId: string;
  resourceType: MediaDoc["resourceType"];
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  folder: string;
  alt: string;
  caption: string;
  createdAt?: Date;
}

function toMediaItem(doc: MediaDoc & { _id: unknown }): MediaItem {
  return {
    id: String(doc._id),
    filename: doc.filename,
    originalName: doc.originalName,
    secureUrl: doc.secureUrl,
    publicId: doc.publicId,
    resourceType: doc.resourceType,
    format: doc.format,
    width: doc.width,
    height: doc.height,
    bytes: doc.bytes,
    folder: doc.folder ?? "",
    alt: doc.alt ?? "",
    caption: doc.caption ?? "",
    createdAt: doc.createdAt,
  };
}

export async function listMedia(
  options: { folder?: string; limit?: number } = {},
): Promise<MediaItem[]> {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);

  try {
    await connectToDatabase();
    const filter: Record<string, unknown> = { deletedAt: null };
    if (options.folder) filter.folder = options.folder;

    const docs = await MediaModel.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean<(MediaDoc & { _id: unknown })[]>();

    return docs.map(toMediaItem);
  } catch {
    return [];
  }
}
