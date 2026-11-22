import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

let configured = false;

function ensureConfigured() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary belum dikonfigurasi pada environment server.");
  }

  if (!configured) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configured = true;
  }

  return cloudinary;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

export function normalizeFolder(folder: string): string {
  const cleaned = folder
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9/_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\/+|\/+$/g, "")
    .slice(0, 200);

  return cleaned || "kspm-unipi";
}

export function buildPublicId(folder: string, originalName: string): string {
  const base = originalName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "gambar";
  const unique = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  return `${normalizeFolder(folder)}/${base}-${unique}`;
}

export interface UploadedAsset {
  publicId: string;
  secureUrl: string;
  filename: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  folder: string;
}

export async function uploadImage(options: {
  buffer: Buffer;
  folder: string;
  originalName: string;
  /** Konversi paksa saat unggah, mis. SVG menjadi PNG. */
  format?: "png";
}): Promise<UploadedAsset> {
  const api = ensureConfigured();
  const folder = normalizeFolder(options.folder);
  const publicId = buildPublicId(folder, options.originalName);

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = api.uploader.upload_stream(
      {
        folder,
        public_id: publicId.slice(folder.length + 1),
        resource_type: "image",
        quality: "auto:good",
        fetch_format: "auto",
        overwrite: false,
        ...(options.format ? { format: options.format } : {}),
      },
      (error, response) => {
        if (error || !response) {
          reject(new Error(error?.message ?? "Unggah ke Cloudinary gagal."));
          return;
        }
        resolve(response);
      },
    );

    stream.end(options.buffer);
  });

  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
    filename: result.public_id.split("/").pop() ?? result.public_id,
    format: result.format ?? "jpg",
    width: result.width,
    height: result.height,
    bytes: result.bytes,
    folder: result.folder ?? folder,
  };
}

export async function destroyAsset(publicId: string): Promise<void> {
  const api = ensureConfigured();
  try {
    await api.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  } catch (error) {
    console.warn(
      "[cloudinary] gagal menghapus aset:",
      error instanceof Error ? error.message : "unknown",
    );
    throw new Error("Gagal menghapus aset dari Cloudinary.");
  }
}

/** Mengambil public ID dari URL Cloudinary milik akun ini. */
export function cloudinaryPublicIdFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "res.cloudinary.com") return null;

    const marker = "/image/upload/";
    const markerIndex = parsed.pathname.indexOf(marker);
    if (markerIndex === -1) return null;

    const segments = parsed.pathname
      .slice(markerIndex + marker.length)
      .split("/")
      .filter(Boolean);

    if (segments[0] && /^v\d+$/.test(segments[0])) segments.shift();

    // Lewati segmen transformasi seperti f_auto,q_auto atau w_400.
    while (segments.length > 1 && /^[a-z]{1,3}_[^/]+$/i.test(segments[0])) {
      segments.shift();
    }

    const publicId = segments.join("/").replace(/\.[a-z0-9]+$/i, "");
    return publicId || null;
  } catch {
    return null;
  }
}

export async function renameAsset(options: {
  currentPublicId: string;
  folder: string;
  newName: string;
}): Promise<{ publicId: string; secureUrl: string; filename: string }> {
  const api = ensureConfigured();
  const folder = normalizeFolder(options.folder);
  const base = options.newName
    .trim()
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  if (!base) throw new Error("Nama berkas tidak valid.");

  const target = `${folder}/${base}`;

  if (target === options.currentPublicId) {
    return {
      publicId: options.currentPublicId,
      secureUrl: "",
      filename: base,
    };
  }

  const result = await api.uploader.rename(options.currentPublicId, target, {
    overwrite: false,
    invalidate: true,
    resource_type: "image",
  });

  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
    filename: result.public_id.split("/").pop() ?? base,
  };
}

export async function listCloudinaryFolders(): Promise<string[]> {
  if (!isCloudinaryConfigured()) return [];

  const api = ensureConfigured();

  try {
    const root = (await api.api.root_folders()) as { folders?: { name: string }[] };
    const rootNames = (root.folders ?? []).map((folder) => folder.name);
    const container = rootNames.includes("kspm-unipi") ? "kspm-unipi" : rootNames[0];
    if (!container) return [];

    const sub = (await api.api.sub_folders(container)) as { folders?: { path: string }[] };
    return [container, ...(sub.folders ?? []).map((folder) => folder.path)];
  } catch (error) {
    console.warn(
      "[cloudinary] gagal membaca folder:",
      error instanceof Error ? error.message : "unknown",
    );
    return [];
  }
}

export async function createCloudinaryFolder(folder: string): Promise<string> {
  const api = ensureConfigured();
  const normalized = normalizeFolder(folder);

  await api.api.create_folder(normalized).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "";
    if (!/already exists/i.test(message)) throw new Error("Gagal membuat folder.");
  });

  return normalized;
}
