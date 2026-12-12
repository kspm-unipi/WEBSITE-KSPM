import "server-only";
import mongoose from "mongoose";
import { ApiError } from "@/lib/auth/api";
import { logActivity } from "@/lib/auth/audit";
import type { Actor, AuditContext } from "@/lib/admin/content-service";
import { connectToDatabase } from "@/lib/mongodb";
import {
  CLOUDINARY_FAILURE_MESSAGES,
  cloudinaryFailureStatus,
  createCloudinaryFolder,
  describeCloudinaryFailure,
  destroyAsset,
  hasCloudinaryConfig,
  listCloudinaryFolders,
  renameAsset,
  sanitizeCloudinaryMessage,
  uploadImage,
} from "@/lib/cloudinary";
import { ArticleModel } from "@/models/Article";
import { BannerModel } from "@/models/Banner";
import { EventModel } from "@/models/Event";
import { GalleryModel } from "@/models/Gallery";
import { LeadershipModel } from "@/models/Leadership";
import { MediaModel } from "@/models/Media";
import { PageModel } from "@/models/Page";
import { PageSectionModel } from "@/models/PageSection";
import { PartnerModel } from "@/models/Partner";
import { ProgramModel } from "@/models/Program";
import { SiteSettingsModel } from "@/models/SiteSettings";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_UPLOAD_FILES = 10;

const allowedMimeTypes = new Map<string, string[]>([
  ["image/jpeg", ["jpg", "jpeg"]],
  ["image/png", ["png"]],
  ["image/webp", ["webp"]],
  ["image/gif", ["gif"]],
  ["image/avif", ["avif"]],
  ["image/svg+xml", ["svg"]],
]);

const signatures: { mime: string; test: (buffer: Buffer) => boolean }[] = [
  {
    mime: "image/jpeg",
    test: (buffer) => buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  },
  {
    mime: "image/png",
    test: (buffer) =>
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    mime: "image/gif",
    test: (buffer) => {
      if (buffer.length < 6) return false;
      const signature = buffer.subarray(0, 6).toString("ascii");
      return signature === "GIF87a" || signature === "GIF89a";
    },
  },
  {
    mime: "image/webp",
    test: (buffer) =>
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP",
  },
  {
    mime: "image/avif",
    test: (buffer) => {
      if (buffer.length < 12 || buffer.subarray(4, 8).toString("ascii") !== "ftyp") return false;
      const brand = buffer.subarray(8, 12).toString("ascii");
      return brand === "avif" || brand === "avis";
    },
  },
  {
    mime: "image/svg+xml",
    test: (buffer) => {
      const head = buffer.subarray(0, 8192).toString("utf8").trimStart().toLowerCase();
      return head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"));
    },
  },
];

function isSafeSvg(buffer: Buffer): boolean {
  const source = buffer.toString("utf8").toLowerCase();
  return !/<script|<foreignobject|javascript:|onload\s*=|onerror\s*=/.test(source);
}

function detectImageMime(buffer: Buffer): string | null {
  return signatures.find((signature) => signature.test(buffer))?.mime ?? null;
}

export interface MediaReference {
  module: string;
  label: string;
  title: string;
  href: string;
  field: string;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface MediaRow {
  id: string;
  filename: string;
  originalName: string;
  secureUrl: string;
  publicId: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  folder: string;
  alt: string;
  caption: string;
  createdAt: string;
}

export async function listMediaAdmin(options: {
  q?: string;
  folder?: string;
  format?: string;
  page?: number;
  perPage?: number;
}) {
  await connectToDatabase();

  const page = Math.max(1, options.page ?? 1);
  const perPage = Math.min(60, Math.max(12, options.perPage ?? 24));
  const filter: Record<string, unknown> = { deletedAt: null };

  if (options.folder) filter.folder = options.folder;
  if (options.format) filter.format = options.format;
  if (options.q) {
    const regex = new RegExp(escapeRegex(options.q), "i");
    filter.$or = [
      { filename: regex },
      { originalName: regex },
      { alt: regex },
      { caption: regex },
      { publicId: regex },
    ];
  }

  const [docs, total, folderRows, formatRows] = await Promise.all([
    MediaModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * perPage)
      .limit(perPage)
      .lean(),
    MediaModel.countDocuments(filter),
    MediaModel.distinct("folder", { deletedAt: null }),
    MediaModel.distinct("format", { deletedAt: null }),
  ]);

  return {
    items: docs.map((doc) => ({
      id: String(doc._id),
      filename: doc.filename,
      originalName: doc.originalName,
      secureUrl: doc.secureUrl,
      publicId: doc.publicId,
      format: doc.format,
      width: doc.width,
      height: doc.height,
      bytes: doc.bytes,
      folder: doc.folder ?? "",
      alt: doc.alt ?? "",
      caption: doc.caption ?? "",
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : "",
    })) satisfies MediaRow[],
    total,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil(total / perPage)),
    folders: (folderRows as string[]).filter(Boolean).sort(),
    formats: (formatRows as string[]).filter(Boolean).sort(),
  };
}

export async function listAllFolders(): Promise<string[]> {
  await connectToDatabase();
  const dbFolders = ((await MediaModel.distinct("folder", { deletedAt: null })) as string[])
    .filter(Boolean);
  const cloudFolders = await listCloudinaryFolders().catch((error: unknown) => {
    throw toCloudinaryApiError(error);
  });
  return [...new Set([...dbFolders, ...cloudFolders])].sort();
}

export async function createFolder(
  name: string,
  actor?: Actor,
  ctx?: AuditContext,
): Promise<string> {
  if (!(await hasCloudinaryConfig())) {
    throw new ApiError(
      503,
      "Cloudinary belum dikonfigurasi. Isi kredensial pada menu Pengaturan Integrasi.",
    );
  }

  const folder = await createCloudinaryFolder(name).catch((error: unknown) => {
    throw toCloudinaryApiError(error);
  });

  if (actor) {
    await logActivity({
      actor,
      action: "create",
      entityType: "media",
      description: `Membuat folder media ${folder}.`,
      metadata: { folder },
      ip: ctx?.ip,
      userAgent: ctx?.userAgent,
    });
  }

  return folder;
}

export async function findMediaReferences(secureUrl: string, publicId: string): Promise<MediaReference[]> {
  await connectToDatabase();

  const url = secureUrl.split("?")[0];
  const idRegex = new RegExp(escapeRegex(publicId));
  const references: MediaReference[] = [];

  const [articles, events, programs, leaders, galleries, banners, pages, sections, settings, partners] =
    await Promise.all([
      ArticleModel.find({ deletedAt: null, thumbnail: url }).select("title slug").lean(),
      EventModel.find({ deletedAt: null, poster: url }).select("title slug").lean(),
      ProgramModel.find({ deletedAt: null, image: url }).select("title slug").lean(),
      LeadershipModel.find({ deletedAt: null, photo: url }).select("name slug").lean(),
      GalleryModel.find({
        deletedAt: null,
        $or: [{ cover: url }, { "images.src": url }],
      })
        .select("title slug")
        .lean(),
      BannerModel.find({ deletedAt: null, $or: [{ image: url }, { mobileImage: url }] })
        .select("title")
        .lean(),
      PageModel.find({ deletedAt: null, "seo.image": url }).select("title slug route").lean(),
      PageSectionModel.find({ deletedAt: null }).select("title key pageSlug content").lean(),
      SiteSettingsModel.find({}).lean(),
      PartnerModel.find({
        deletedAt: null,
        $or: [{ logo: url }, { logoPublicId: publicId }],
      })
        .select("name")
        .lean(),
    ]);

  for (const doc of articles) {
    references.push({
      module: "Artikel",
      label: "artikel",
      title: doc.title,
      href: `/admin/artikel/${String(doc._id)}`,
      field: "thumbnail",
    });
  }
  for (const doc of events) {
    references.push({
      module: "Kegiatan",
      label: "kegiatan",
      title: doc.title,
      href: `/admin/kegiatan/${String(doc._id)}`,
      field: "poster",
    });
  }
  for (const doc of programs) {
    references.push({
      module: "Program kerja",
      label: "program",
      title: doc.title,
      href: `/admin/program-kerja/${String(doc._id)}`,
      field: "image",
    });
  }
  for (const doc of leaders) {
    references.push({
      module: "Pengurus",
      label: "pengurus",
      title: doc.name,
      href: `/admin/pengurus/${String(doc._id)}`,
      field: "photo",
    });
  }
  for (const doc of galleries) {
    references.push({
      module: "Galeri",
      label: "galeri",
      title: doc.title,
      href: `/admin/galeri/${String(doc._id)}`,
      field: "cover/images",
    });
  }
  for (const doc of banners) {
    references.push({
      module: "Banner",
      label: "banner",
      title: doc.title,
      href: `/admin/banner/${String(doc._id)}`,
      field: "image",
    });
  }
  for (const doc of partners) {
    references.push({
      module: "Kolaborasi & Mitra",
      label: "mitra",
      title: doc.name,
      href: `/admin/mitra/${String(doc._id)}`,
      field: "logo",
    });
  }
  for (const doc of pages) {
    references.push({
      module: "Halaman",
      label: "halaman",
      title: doc.title,
      href: `/admin/halaman/${String(doc._id)}`,
      field: "seo.image",
    });
  }
  for (const doc of sections) {
    const serialized = JSON.stringify(doc.content ?? {});
    if (serialized.includes(url) || serialized.includes(publicId)) {
      references.push({
        module: "Seksi halaman",
        label: "section",
        title: String(doc.title ?? doc.key ?? "Seksi"),
        href: `/admin/halaman/${String(doc.pageSlug ?? "")}/seksi`,
        field: "content",
      });
    }
  }
  for (const doc of settings) {
    const serialized = JSON.stringify(doc);
    if (serialized.includes(url) || idRegex.test(serialized)) {
      references.push({
        module: "Pengaturan situs",
        label: "pengaturan",
        title: "Identitas & logo situs",
        href: "/admin/pengaturan",
        field: "settings",
      });
    }
  }
  for (const doc of pages) {
    const full = await PageModel.findById(doc._id).select("content").lean();
    const serialized = JSON.stringify(full?.content ?? {});
    if (serialized.includes(url) || serialized.includes(publicId)) {
      references.push({
        module: "Halaman",
        label: "halaman",
        title: doc.title,
        href: `/admin/halaman/${String(doc._id)}`,
        field: "content",
      });
    }
  }

  return references;
}

export async function getMediaReferences(id: string) {
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "ID media tidak valid.");

  const doc = await MediaModel.findOne({ _id: id, deletedAt: null }).lean();
  if (!doc) throw new ApiError(404, "Media tidak ditemukan.");

  const references = await findMediaReferences(doc.secureUrl, doc.publicId);

  return {
    id: String(doc._id),
    filename: doc.filename,
    secureUrl: doc.secureUrl,
    references,
  };
}

export async function registerUpload(options: {
  actor: Actor;
  file: File;
  asset: {
    publicId: string;
    secureUrl: string;
    filename: string;
    format: string;
    width?: number;
    height?: number;
    bytes: number;
    folder: string;
  };
}) {
  await connectToDatabase();

  const doc = await MediaModel.create({
    filename: options.asset.filename,
    originalName: options.file.name.slice(0, 255),
    secureUrl: options.asset.secureUrl,
    publicId: options.asset.publicId,
    resourceType: "image",
    format: options.asset.format,
    width: options.asset.width,
    height: options.asset.height,
    bytes: options.asset.bytes,
    folder: options.asset.folder,
    alt: "",
    caption: "",
    uploadedBy: options.actor.id,
    status: "published",
    createdBy: options.actor.id,
    updatedBy: options.actor.id,
    deletedAt: null,
  });

  return String(doc._id);
}

function cloudinaryUploadApiError(error: unknown): ApiError {
  const failure = describeCloudinaryFailure(error);

  console.error("[cloudinary] unggah gagal", {
    kind: failure.kind,
    httpCode: failure.httpCode,
    name: failure.name,
    message: sanitizeCloudinaryMessage(failure.message),
  });

  const suffix =
    failure.kind === "unknown" && failure.httpCode ? ` (HTTP ${failure.httpCode})` : "";

  return new ApiError(
    cloudinaryFailureStatus(failure.kind),
    `${CLOUDINARY_FAILURE_MESSAGES[failure.kind]}${suffix}`,
    {
      provider: "cloudinary",
      kind: failure.kind,
      httpCode: failure.httpCode,
    },
  );
}

/**
 * Terjemahkan error jalur Cloudinary non-unggah (folder, rename, hapus) ke
 * ApiError dengan pesan spesifik. Error yang sudah ber-tag `cloudinaryKind`
 * dari lib/cloudinary tidak memuat nilai rahasia, jadi tidak dicatat ulang.
 */
function toCloudinaryApiError(error: unknown): ApiError {
  const tagged = error as {
    cloudinaryKind?: string;
    cloudinaryStatus?: number;
    httpCode?: number | null;
    message?: unknown;
  };

  if (tagged && typeof tagged.cloudinaryStatus === "number") {
    return new ApiError(
      tagged.cloudinaryStatus,
      tagged.message ? String(tagged.message) : "Permintaan Cloudinary tidak dapat diproses.",
    );
  }

  if (tagged && typeof tagged.cloudinaryKind === "string") {
    const kind = tagged.cloudinaryKind as keyof typeof CLOUDINARY_FAILURE_MESSAGES;
    return new ApiError(
      cloudinaryFailureStatus(kind),
      tagged.message ? String(tagged.message) : CLOUDINARY_FAILURE_MESSAGES[kind],
      { provider: "cloudinary", kind, httpCode: tagged.httpCode ?? null },
    );
  }

  return cloudinaryUploadApiError(error);
}

export async function uploadMediaFiles(options: {
  files: File[];
  folder: string;
  actor: Actor;
  ctx?: AuditContext;
}) {
  if (!(await hasCloudinaryConfig())) {
    throw new ApiError(
      503,
      "Cloudinary belum dikonfigurasi. Isi kredensial pada menu Pengaturan Integrasi.",
    );
  }
  if (options.files.length === 0) throw new ApiError(422, "Tidak ada berkas yang diunggah.");
  if (options.files.length > MAX_UPLOAD_FILES) {
    throw new ApiError(422, `Maksimal ${MAX_UPLOAD_FILES} berkas per unggahan.`);
  }

  const uploaded: MediaRow[] = [];

  for (const file of options.files) {
    if (file.size <= 0) throw new ApiError(422, "Berkas kosong tidak dapat diunggah.");
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new ApiError(413, `Ukuran ${file.name} melebihi batas 8 MB.`);
    }

    const expectedExtensions = allowedMimeTypes.get(file.type);
    if (!expectedExtensions) {
      throw new ApiError(415, `Tipe berkas ${file.type || "tidak dikenal"} tidak diizinkan.`);
    }

    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!expectedExtensions.includes(extension)) {
      throw new ApiError(415, "Ekstensi berkas tidak sesuai dengan tipe MIME-nya.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageMime(buffer);
    if (!detected || detected !== file.type) {
      throw new ApiError(
        415,
        `Isi berkas ${file.name} tidak cocok dengan tipe ${file.type || "yang dinyatakan"}.`,
      );
    }
    if (detected === "image/svg+xml" && !isSafeSvg(buffer)) {
      throw new ApiError(422, `SVG ${file.name} mengandung elemen yang tidak diizinkan.`);
    }

    const asset = await uploadImage({
      buffer,
      folder: options.folder,
      originalName: file.name,
      // SVG disimpan sebagai PNG agar aman ditampilkan dan dioptimalkan Next.js.
      format: detected === "image/svg+xml" ? "png" : undefined,
    }).catch((error: unknown) => {
      throw cloudinaryUploadApiError(error);
    });

    let id: string;
    try {
      id = await registerUpload({ actor: options.actor, file, asset });
    } catch (error) {
      const code = (error as { code?: unknown })?.code;
      console.error("[media] gagal mencatat media setelah unggah Cloudinary", {
        name: error instanceof Error ? error.name : "UnknownError",
        code: typeof code === "number" || typeof code === "string" ? String(code) : undefined,
        publicId: asset.publicId,
      });
      throw new ApiError(
        500,
        "Gambar berhasil diunggah ke Cloudinary tetapi gagal dicatat di pustaka media. Periksa koneksi database lalu coba lagi.",
      );
    }

    uploaded.push({
      id,
      filename: asset.filename,
      originalName: file.name,
      secureUrl: asset.secureUrl,
      publicId: asset.publicId,
      format: asset.format,
      width: asset.width,
      height: asset.height,
      bytes: asset.bytes,
      folder: asset.folder,
      alt: "",
      caption: "",
      createdAt: new Date().toISOString(),
    });
  }

  await logActivity({
    actor: options.actor,
    action: "upload",
    entityType: "media",
    description: `Mengunggah ${uploaded.length} media ke Cloudinary.`,
    metadata: { folder: options.folder, count: uploaded.length },
    ip: options.ctx?.ip,
    userAgent: options.ctx?.userAgent,
  }).catch((error: unknown) => {
    // Unggahan sudah berhasil dan tercatat; kegagalan audit tidak boleh
    // membuat pengguna mengulang unggah dan menghasilkan duplikat.
    console.warn(
      "[media] gagal menulis activity log unggahan:",
      error instanceof Error ? error.name : "unknown",
    );
  });

  return uploaded;
}

export async function updateMedia(
  id: string,
  input: { alt?: string; caption?: string; filename?: string },
  actor: Actor,
  ctx?: AuditContext,
) {
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "ID media tidak valid.");

  const doc = await MediaModel.findOne({ _id: id, deletedAt: null }).lean();
  if (!doc) throw new ApiError(404, "Media tidak ditemukan.");

  const set: Record<string, unknown> = {
    updatedBy: actor.id,
  };

  if (input.alt !== undefined) set.alt = input.alt.slice(0, 300);
  if (input.caption !== undefined) set.caption = input.caption.slice(0, 600);

  if (input.filename && input.filename !== doc.filename) {
    const references = await findMediaReferences(doc.secureUrl, doc.publicId);
    if (references.length > 0) {
      throw new ApiError(
        409,
        "Nama berkas tidak dapat diubah karena aset sedang digunakan konten lain.",
        { references },
      );
    }

    const renamed = await renameAsset({
      currentPublicId: doc.publicId,
      folder: doc.folder || "kspm-unipi",
      newName: input.filename,
    }).catch((error: unknown) => {
      throw toCloudinaryApiError(error);
    });

    set.publicId = renamed.publicId;
    set.filename = renamed.filename;
    if (renamed.secureUrl) set.secureUrl = renamed.secureUrl;
  }

  const updated = await MediaModel.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: set },
    { returnDocument: "after" },
  ).lean();

  if (!updated) throw new ApiError(404, "Media tidak ditemukan.");

  await logActivity({
    actor,
    action: "update",
    entityType: "media",
    entityId: id,
    description: "Memperbarui metadata media.",
    metadata: { fields: Object.keys(set).filter((key) => key !== "updatedBy") },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  return {
    id,
    filename: updated.filename,
    secureUrl: updated.secureUrl,
    publicId: updated.publicId,
    alt: updated.alt,
    caption: updated.caption,
  };
}

export async function deleteMedia(
  id: string,
  options: { force: boolean },
  actor: Actor,
  ctx?: AuditContext,
) {
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "ID media tidak valid.");

  const doc = await MediaModel.findOne({ _id: id, deletedAt: null }).lean();
  if (!doc) throw new ApiError(404, "Media tidak ditemukan.");

  const references = await findMediaReferences(doc.secureUrl, doc.publicId);

  if (references.length > 0 && !options.force) {
    throw new ApiError(
      409,
      "Aset masih digunakan oleh konten lain. Periksa daftar referensi sebelum menghapus.",
      { references },
    );
  }

  await destroyAsset(doc.publicId).catch((error: unknown) => {
    throw toCloudinaryApiError(error);
  });

  await MediaModel.deleteOne({ _id: id });

  await logActivity({
    actor,
    action: "delete",
    entityType: "media",
    entityId: id,
    description: `Menghapus media ${doc.filename} dari Cloudinary.`,
    metadata: {
      publicId: doc.publicId,
      forced: options.force,
      references: references.map((reference) => `${reference.module}:${reference.title}`),
    },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  return { id };
}
