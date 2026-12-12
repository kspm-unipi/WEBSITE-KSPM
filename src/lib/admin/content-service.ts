import "server-only";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/auth/api";
import { logActivity } from "@/lib/auth/audit";
import { can } from "@/lib/auth/permissions";
import {
  cloudinaryPublicIdFromUrl,
  destroyAsset,
  sanitizeCloudinaryMessage,
} from "@/lib/cloudinary";
import { connectToDatabase } from "@/lib/mongodb";
import { toPlainRecord } from "@/lib/plain";
import { contentQuerySchema, type ContentQuery, type WorkflowAction } from "@/lib/validation/admin-content";
import { pageContentSchemas, pageSlugs } from "@/lib/validation/pages";
import type { AdminRole, ContentStatus } from "@/lib/validation/common";
import { ArticleModel } from "@/models/Article";
import { BannerModel } from "@/models/Banner";
import { CategoryModel } from "@/models/Category";
import { TagModel } from "@/models/Tag";
import { EventModel } from "@/models/Event";
import { GalleryModel } from "@/models/Gallery";
import { LeadershipModel } from "@/models/Leadership";
import { NavigationModel } from "@/models/Navigation";
import { MediaModel } from "@/models/Media";
import { PageModel } from "@/models/Page";
import { PageSectionModel } from "@/models/PageSection";
import { PartnerModel } from "@/models/Partner";
import { ProgramModel } from "@/models/Program";
import { RevisionModel, type RevisionAction } from "@/models/Revision";
import { TestimonialModel } from "@/models/Testimonial";
import { getModuleMeta, type ContentModuleMeta } from "./content-meta";
import { findMediaReferences } from "./media-service";
import { assertModulePermission } from "./module-permissions";
import { assertLeadershipPeriod } from "./period-service";
import { assertCustomPageRoute } from "./page-route";
import {
  articleAdminSchema,
  bannerAdminSchema,
  eventAdminSchema,
  galleryAdminSchema,
  leaderAdminSchema,
  navigationAdminSchema,
  pageAdminSchema,
  pageUpdateSchema,
  partnerAdminSchema,
  programAdminSchema,
  taxonomyAdminSchema,
  testimonialAdminSchema,
} from "@/lib/validation/admin-content";

export interface AuditContext {
  ip?: string;
  userAgent?: string;
}

export interface Actor {
  id: string;
  name: string;
  role: AdminRole;
}

interface ModuleRuntime {
  meta: ContentModuleMeta;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: mongoose.Model<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createSchema: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateSchema: any;
  searchFields: string[];
  sortFields: Record<string, Record<string, 1 | -1>>;
  subtitleField?: string;
  categoryField?: string;
}

function runtime(key: string): ModuleRuntime {
  const meta = getModuleMeta(key);
  if (!meta) throw new ApiError(404, "Modul konten tidak ditemukan.");

  switch (key) {
    case "artikel":
      return {
        meta,
        model: ArticleModel,
        createSchema: articleAdminSchema,
        updateSchema: articleAdminSchema.partial(),
        searchFields: ["title", "excerpt", "author", "category"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { title: 1 },
          date: { date: -1 },
          order: { date: -1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "category",
        categoryField: "category",
      };
    case "kategori":
      return {
        meta,
        model: CategoryModel,
        createSchema: taxonomyAdminSchema,
        updateSchema: taxonomyAdminSchema.partial(),
        searchFields: ["name", "slug", "description"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { name: 1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "slug",
      };
    case "tag":
      return {
        meta,
        model: TagModel,
        createSchema: taxonomyAdminSchema,
        updateSchema: taxonomyAdminSchema.partial(),
        searchFields: ["name", "slug", "description"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { name: 1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "slug",
      };
    case "kegiatan":
      return {
        meta,
        model: EventModel,
        createSchema: eventAdminSchema,
        updateSchema: eventAdminSchema.partial(),
        searchFields: ["title", "description", "location", "category"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { title: 1 },
          date: { date: -1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "category",
        categoryField: "category",
      };
    case "program-kerja":
      return {
        meta,
        model: ProgramModel,
        createSchema: programAdminSchema,
        updateSchema: programAdminSchema.partial(),
        searchFields: ["title", "description", "category"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { title: 1 },
          order: { order: 1 },
          date: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "category",
        categoryField: "category",
      };
    case "pengurus":
      return {
        meta,
        model: LeadershipModel,
        createSchema: leaderAdminSchema,
        updateSchema: leaderAdminSchema.partial(),
        searchFields: ["name", "role", "division", "period"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { order: 1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "role",
        categoryField: "division",
      };
    case "galeri":
      return {
        meta,
        model: GalleryModel,
        createSchema: galleryAdminSchema,
        updateSchema: galleryAdminSchema.partial(),
        searchFields: ["title", "album", "description"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { title: 1 },
          date: { date: -1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "album",
        categoryField: "album",
      };
    case "testimoni":
      return {
        meta,
        model: TestimonialModel,
        createSchema: testimonialAdminSchema,
        updateSchema: testimonialAdminSchema.partial(),
        searchFields: ["name", "role", "quote"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { order: 1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "role",
      };
    case "banner":
      return {
        meta,
        model: BannerModel,
        createSchema: bannerAdminSchema,
        updateSchema: bannerAdminSchema.partial(),
        searchFields: ["title", "placement", "pageSlug"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { title: 1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "placement",
      };
    case "mitra":
      return {
        meta,
        model: PartnerModel,
        createSchema: partnerAdminSchema,
        updateSchema: partnerAdminSchema.partial(),
        searchFields: ["name", "description", "websiteUrl", "category"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { name: 1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "category",
        categoryField: "category",
      };
    case "halaman":
      return {
        meta,
        model: PageModel,
        createSchema: pageAdminSchema,
        updateSchema: pageUpdateSchema,
        searchFields: ["title", "slug", "route"],
        sortFields: {
          updated: { updatedAt: -1 },
          created: { createdAt: -1 },
          title: { title: 1 },
          order: { order: 1 },
          published: { publishedAt: -1 },
        },
        subtitleField: "route",
      };
    case "navigasi":
      return {
        meta,
        model: NavigationModel,
        createSchema: navigationAdminSchema,
        updateSchema: navigationAdminSchema.partial(),
        searchFields: ["key"],
        sortFields: { updated: { updatedAt: -1 }, created: { createdAt: -1 } },
        subtitleField: "key",
      };
    default:
      throw new ApiError(404, "Modul konten tidak ditemukan.");
  }
}

export function getContentModule(key: string): ContentModuleMeta {
  const meta = getModuleMeta(key);
  if (!meta) throw new ApiError(404, "Modul konten tidak ditemukan.");
  return meta;
}

function normalizeNavigationItems(items: unknown): Array<Record<string, unknown>> {
  const rows = Array.isArray(items) ? items : [];

  return rows.map((raw, index) => {
    const item = raw as Record<string, unknown>;
    const children = Array.isArray(item.children) ? item.children : [];

    return {
      ...item,
      order: index,
      children: children.map((child, childIndex) => ({
        ...(child as Record<string, unknown>),
        order: childIndex,
      })),
    };
  });
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stringValue(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (value === null || value === undefined) return "";
  return String(value);
}

function serializeDoc(meta: ContentModuleMeta, doc: Record<string, unknown>) {
  const id = String(doc._id ?? "");
  const slug = meta.slugField ? stringValue(doc[meta.slugField]) : "";
  // ObjectId (createdBy/updatedBy), Date, subdokumen, dan array dinormalkan
  // agar aman melewati batas Server → Client Component.
  const record = toPlainRecord(doc, { omit: ["_id"] });

  return {
    id,
    slug,
    title: stringValue(doc[meta.titleField]) || "Tanpa judul",
    status: (stringValue(doc.status) || "draft") as ContentStatus,
    updatedAt: stringValue(doc.updatedAt),
    createdAt: stringValue(doc.createdAt),
    publishedAt: stringValue(doc.publishedAt),
    publicHref: meta.publicPath ? meta.publicPath(doc) : null,
    record,
  };
}

export interface ContentListRow {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  status: ContentStatus;
  featured: boolean;
  updatedAt: string;
  createdAt: string;
  publishedAt: string;
  publicHref: string | null;
}

export interface ContentListResult {
  items: ContentListRow[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
}

export async function listContent(
  key: string,
  rawQuery: Record<string, string | undefined> | ContentQuery,
): Promise<ContentListResult> {
  const runtimeModule = runtime(key);
  await connectToDatabase();

  const query = contentQuerySchema.parse(rawQuery);
  const filter: Record<string, unknown> = { deletedAt: null };

  if (query.status !== "all") filter.status = query.status;
  if (query.category && runtimeModule.categoryField) {
    filter[runtimeModule.categoryField] = query.category;
  }
  if (query.period && runtimeModule.meta.key === "pengurus") {
    filter.period = query.period;
  }
  if (query.q) {
    const regex = new RegExp(escapeRegex(query.q), "i");
    filter.$or = runtimeModule.searchFields.map((field) => ({ [field]: regex }));
  }

  const sortBase = runtimeModule.sortFields[query.sort] ?? runtimeModule.sortFields.updated;
  const sort = Object.fromEntries(
    Object.entries(sortBase).map(([field, direction]) => [
      field,
      query.order === "asc" && direction !== -1 ? 1 : query.order === "desc" && direction !== 1 ? -1 : direction,
    ]),
  );

  const skip = (query.page - 1) * query.perPage;

  const [docs, total] = await Promise.all([
    runtimeModule.model
      .find(filter)
      .sort(sort)
      .skip(skip)
      .limit(query.perPage)
      .lean<Record<string, unknown>[]>(),
    runtimeModule.model.countDocuments(filter),
  ]);

  const subtitleField = runtimeModule.subtitleField;

  return {
    items: docs.map((doc) => {
      const serialized = serializeDoc(runtimeModule.meta, doc);
      return {
        id: serialized.id,
        title: serialized.title,
        subtitle: subtitleField ? stringValue(doc[subtitleField]) : "",
        slug: serialized.slug,
        status: serialized.status,
        featured: Boolean(doc.featured),
        updatedAt: serialized.updatedAt,
        createdAt: serialized.createdAt,
        publishedAt: serialized.publishedAt,
        publicHref: serialized.publicHref,
      };
    }),
    total,
    page: query.page,
    perPage: query.perPage,
    pageCount: Math.max(1, Math.ceil(total / query.perPage)),
  };
}

export async function getContentRecord(key: string, id: string) {
  const runtimeModule = runtime(key);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "ID konten tidak valid.");

  const doc = await runtimeModule.model
    .findOne({ _id: id, deletedAt: null })
    .lean<Record<string, unknown>>();

  if (!doc) throw new ApiError(404, "Konten tidak ditemukan atau sudah dihapus.");

  return serializeDoc(runtimeModule.meta, doc);
}

export async function getContentBySlug(key: string, slug: string) {
  const runtimeModule = runtime(key);
  await connectToDatabase();

  const doc = await runtimeModule.model
    .findOne({ slug, deletedAt: null })
    .lean<Record<string, unknown>>();

  return doc ? serializeDoc(runtimeModule.meta, doc) : null;
}

async function ensureUniqueSlug(
  runtimeModule: ModuleRuntime,
  slug: string,
  excludeId?: string,
) {
  const filter: Record<string, unknown> = { slug };
  if (excludeId) filter._id = { $ne: excludeId };

  const exists = await runtimeModule.model.exists(filter);
  if (exists) {
    throw new ApiError(
      409,
      "Slug sudah dipakai konten lain (termasuk konten terhapus). Gunakan slug berbeda.",
    );
  }
}

function parseInput(runtimeModule: ModuleRuntime, input: unknown, mode: "create" | "update") {
  const schema = mode === "create" ? runtimeModule.createSchema : runtimeModule.updateSchema;
  const result = schema.safeParse(input);

  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {};

    for (const issue of (result.error as import("zod").ZodError).issues) {
      const path = issue.path.join(".") || "_";
      (fieldErrors[path] ??= []).push(issue.message);
    }

    throw new ApiError(422, "Data tidak valid.", { fieldErrors });
  }

  return result.data as Record<string, unknown>;
}

function validatePageContent(
  runtimeModule: ModuleRuntime,
  data: Record<string, unknown>,
): void {
  if (runtimeModule.meta.key !== "halaman") return;

  const slug = String(data.slug ?? "");
  const content = data.content;

  if (!pageSlugs.includes(slug as (typeof pageSlugs)[number])) return;
  if (content === undefined) return;

  const schema = pageContentSchemas[slug as keyof typeof pageContentSchemas];
  const parsed = schema.safeParse(content ?? {});

  if (!parsed.success) {
    throw new ApiError(422, "Struktur konten halaman tidak sesuai skema slug tersebut.", {
      fieldErrors: {
        content: parsed.error.issues.map(
          (issue) => `${issue.path.join(".") || "konten"}: ${issue.message}`,
        ),
      },
    });
  }
}

async function writeRevision(options: {
  runtimeModule: ModuleRuntime;
  entityId: mongoose.Types.ObjectId | string;
  action: RevisionAction;
  snapshot: Record<string, unknown>;
  actor: Actor;
}) {
  const { runtimeModule, entityId, action, snapshot, actor } = options;

  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(snapshot)) {
    if (["__v", "createdAt", "updatedAt"].includes(key)) continue;
    clean[key] = value instanceof Date ? value.toISOString() : value;
  }

  await RevisionModel.create({
    entityType: runtimeModule.meta.entityType,
    entityId,
    action,
    title: String(snapshot[runtimeModule.meta.titleField] ?? ""),
    snapshot: clean,
    changedBy: actor.id,
    actorName: actor.name,
  });
}

const publicPathsByModule: Record<string, (doc: Record<string, unknown>) => string[]> = {
  artikel: (doc) => ["/", "/artikel", `/artikel/${String(doc.slug ?? "")}`],
  kegiatan: (doc) => ["/", "/kegiatan", `/kegiatan/${String(doc.slug ?? "")}`],
  "program-kerja": () => ["/", "/program-kerja"],
  pengurus: () => ["/", "/pengurus", "/tentang"],
  galeri: () => ["/", "/galeri"],
  testimoni: () => ["/"],
  mitra: () => ["/"],
  banner: (doc) => {
    const paths = new Set([
      "/",
      "/artikel",
      "/kegiatan",
      "/program-kerja",
      "/pengurus",
      "/galeri",
      "/tentang",
      "/kontak",
      "/bergabung",
    ]);
    const slug = typeof doc.pageSlug === "string" ? doc.pageSlug : "";
    if (slug) paths.add(`/${slug}`);
    return [...paths];
  },
  halaman: (doc) => [String(doc.route ?? "/")],
  navigasi: () => ["/"],
  kategori: () => ["/", "/artikel"],
  tag: () => ["/", "/artikel"],
};

function revalidateContent(meta: ContentModuleMeta, doc: Record<string, unknown>): void {
  const builder = publicPathsByModule[meta.key];
  if (!builder) return;

  for (const path of builder(doc)) {
    try {
      revalidatePath(path);
    } catch {
      // di luar konteks request (mis. CLI) revalidate dilewati
    }
  }
}

/**
 * Hapus aset logo mitra dari Cloudinary hanya bila tidak dipakai konten lain.
 * Media record ikut dibersihkan agar pustaka media tidak menyimpan aset rusak.
 */
async function cleanupPartnerAsset(doc: Record<string, unknown>): Promise<void> {
  const logo = typeof doc.logo === "string" ? doc.logo.trim() : "";
  if (!logo) return;

  const storedPublicId =
    typeof doc.logoPublicId === "string" ? doc.logoPublicId.trim() : "";
  const publicId = storedPublicId || cloudinaryPublicIdFromUrl(logo);
  if (!publicId) return;

  try {
    const references = await findMediaReferences(logo, publicId);
    if (references.length > 0) return;

    await destroyAsset(publicId);
    await MediaModel.deleteMany({ publicId });
  } catch (error) {
    console.warn(
      "[mitra] gagal membersihkan aset logo lama:",
      sanitizeCloudinaryMessage(error instanceof Error ? error.message : "unknown"),
    );
  }
}

async function writeAudit(options: {
  actor: Actor;
  action: "create" | "update" | "delete" | "restore" | "revert" | "publish" | "unpublish";
  runtimeModule: ModuleRuntime;
  entityId: string;
  description: string;
  metadata?: Record<string, unknown>;
  ctx?: AuditContext;
}) {
  await logActivity({
    actor: options.actor,
    action: options.action,
    entityType: options.runtimeModule.meta.entityType,
    entityId: options.entityId,
    description: options.description,
    metadata: options.metadata,
    ip: options.ctx?.ip,
    userAgent: options.ctx?.userAgent,
  });
}

export async function createContent(
  key: string,
  input: unknown,
  actor: Actor,
  ctx?: AuditContext,
) {
  assertModulePermission(actor.role, key, "create");
  const runtimeModule = runtime(key);
  await connectToDatabase();

  const data = parseInput(runtimeModule, input, "create");
  if (data.slug) await ensureUniqueSlug(runtimeModule, String(data.slug));
  validatePageContent(runtimeModule, data);

  if (key === "pengurus") {
    const period = await assertLeadershipPeriod(String(data.period ?? ""));
    data.period = period.label;
    data.periodId = new mongoose.Types.ObjectId(period.id);
  }

  if (key === "navigasi") {
    data.key = "main";
    data.items = normalizeNavigationItems(data.items);
  }

  if (key === "halaman") {
    (data as Record<string, unknown>).isSystem = false;
    data.route = assertCustomPageRoute(String(data.route ?? ""));
  }

  const doc = await runtimeModule.model.create({
    ...data,
    status: "draft",
    published: key === "artikel" ? false : undefined,
    publishedAt: null,
    deletedAt: null,
    createdBy: actor.id,
    updatedBy: actor.id,
  });

  const plain = doc.toObject() as Record<string, unknown>;

  await writeRevision({
    runtimeModule,
    entityId: doc._id,
    action: "create",
    snapshot: plain,
    actor,
  });
  await writeAudit({
    actor,
    action: "create",
    runtimeModule,
    entityId: String(doc._id),
    description: `Membuat ${runtimeModule.meta.singular.toLowerCase()} baru.`,
    metadata: { slug: data.slug ?? null, status: "draft" },
    ctx,
  });

  revalidateContent(runtimeModule.meta, plain);

  return serializeDoc(runtimeModule.meta, plain);
}

export async function updateContent(
  key: string,
  id: string,
  input: unknown,
  actor: Actor,
  ctx?: AuditContext,
) {
  assertModulePermission(actor.role, key, "update");
  const runtimeModule = runtime(key);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "ID konten tidak valid.");

  const existing = await runtimeModule.model
    .findOne({ _id: id, deletedAt: null })
    .lean<Record<string, unknown>>();

  if (!existing) throw new ApiError(404, "Konten tidak ditemukan atau sudah dihapus.");

  const data = parseInput(runtimeModule, input, "update");

  if (data.slug && data.slug !== existing.slug) {
    await ensureUniqueSlug(runtimeModule, String(data.slug), id);
  }

  validatePageContent(runtimeModule, { ...existing, ...data });

  if (key === "pengurus") {
    const period = await assertLeadershipPeriod(
      String(data.period ?? existing.period ?? ""),
    );
    data.period = period.label;
    data.periodId = new mongoose.Types.ObjectId(period.id);
  }

  if (key === "navigasi" && Array.isArray(data.items)) {
    data.items = normalizeNavigationItems(data.items);
  }

  if (key === "halaman" && existing.isSystem !== true) {
    if (data.route !== undefined) {
      data.route = assertCustomPageRoute(String(data.route));
    }
  }

  const wasPublished = existing.status === "published";
  const demote = wasPublished && !can(actor.role, "content.publish");

  if (demote) {
    data.status = "review";
    if (key === "artikel") data.published = false;
  } else if (key === "artikel") {
    data.published = wasPublished;
  }

  data.updatedBy = actor.id;

  const updated = await runtimeModule.model
    .findOneAndUpdate({ _id: id, deletedAt: null }, { $set: data }, { returnDocument: "after" })
    .lean<Record<string, unknown>>();

  if (!updated) throw new ApiError(404, "Konten tidak ditemukan atau sudah dihapus.");

  if (key === "halaman" && data.slug && data.slug !== existing.slug) {
    await PageSectionModel.updateMany(
      { pageId: id, deletedAt: null },
      { $set: { pageSlug: String(data.slug), updatedBy: actor.id } },
    );
  }

  if (key === "kategori" && typeof data.name === "string" && data.name !== existing.name) {
    await ArticleModel.updateMany(
      { category: String(existing.name), deletedAt: null },
      { $set: { category: data.name, updatedBy: actor.id } },
    );
  }

  if (key === "tag" && typeof data.name === "string" && data.name !== existing.name) {
    await ArticleModel.updateMany(
      { tags: String(existing.name), deletedAt: null },
      { $set: { "tags.$[tag]": data.name, updatedBy: actor.id } },
      { arrayFilters: [{ tag: String(existing.name) }] },
    );
  }

  if (key === "kategori" || key === "tag") {
    try {
      revalidatePath("/artikel/[slug]", "page");
    } catch {
      // di luar konteks request
    }
  }

  if (key === "mitra") {
    const previousLogo = typeof existing.logo === "string" ? existing.logo : "";
    const nextLogo = typeof updated.logo === "string" ? updated.logo : previousLogo;
    if (previousLogo && previousLogo !== nextLogo) {
      await cleanupPartnerAsset(existing);
    }
  }

  await writeRevision({
    runtimeModule,
    entityId: id,
    action: "update",
    snapshot: updated,
    actor,
  });
  await writeAudit({
    actor,
    action: "update",
    runtimeModule,
    entityId: id,
    description: demote
      ? `Memperbarui ${runtimeModule.meta.singular.toLowerCase()}; status dikembalikan ke review karena tidak memiliki izin menerbitkan.`
      : `Memperbarui ${runtimeModule.meta.singular.toLowerCase()}.`,
    metadata: {
      fields: Object.keys(data).filter((field) => field !== "updatedBy"),
      statusFrom: existing.status ?? null,
      statusTo: demote ? "review" : (existing.status ?? null),
    },
    ctx,
  });

  revalidateContent(runtimeModule.meta, updated);

  return serializeDoc(runtimeModule.meta, updated);
}

export async function deleteContent(key: string, id: string, actor: Actor, ctx?: AuditContext) {
  assertModulePermission(actor.role, key, "delete");
  const runtimeModule = runtime(key);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "ID konten tidak valid.");

  const doc = await runtimeModule.model
    .findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { deletedAt: new Date(), updatedBy: actor.id } },
      { returnDocument: "after" },
    )
    .lean<Record<string, unknown>>();

  if (!doc) throw new ApiError(404, "Konten tidak ditemukan atau sudah dihapus.");

  if (key === "halaman") {
    await PageSectionModel.updateMany(
      { pageId: id, deletedAt: null },
      { $set: { deletedAt: new Date(), updatedBy: actor.id } },
    );
  }

  if (key === "mitra") {
    await cleanupPartnerAsset(doc);
  }

  await writeRevision({
    runtimeModule,
    entityId: id,
    action: "delete",
    snapshot: doc,
    actor,
  });
  await writeAudit({
    actor,
    action: "delete",
    runtimeModule,
    entityId: id,
    description: `Menghapus (soft delete) ${runtimeModule.meta.singular.toLowerCase()}.`,
    metadata: { slug: doc.slug ?? null, status: doc.status ?? null },
    ctx,
  });

  revalidateContent(runtimeModule.meta, doc);

  return { id };
}

const transitions: Record<WorkflowAction, ContentStatus[]> = {
  submit_review: ["draft", "review"],
  publish: ["draft", "review", "archived"],
  unpublish: ["published"],
  archive: ["published", "draft", "review"],
  unarchive: ["archived"],
};

const nextStatus: Record<WorkflowAction, ContentStatus> = {
  submit_review: "review",
  publish: "published",
  unpublish: "draft",
  archive: "archived",
  unarchive: "draft",
};

export async function runWorkflow(
  key: string,
  id: string,
  action: WorkflowAction,
  actor: Actor,
  ctx?: AuditContext,
) {
  assertModulePermission(actor.role, key, action === "submit_review" ? "update" : "publish");
  const runtimeModule = runtime(key);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "ID konten tidak valid.");

  const doc = await runtimeModule.model
    .findOne({ _id: id, deletedAt: null })
    .lean<Record<string, unknown>>();

  if (!doc) throw new ApiError(404, "Konten tidak ditemukan atau sudah dihapus.");

  const current = String(doc.status ?? "draft") as ContentStatus;

  if (key === "halaman" && action === "publish" && doc.isSystem !== true) {
    assertCustomPageRoute(String(doc.route ?? ""));
  }

  if (!transitions[action].includes(current)) {
    throw new ApiError(
      409,
      `Aksi ${action.replace("_", " ")} tidak dapat dilakukan dari status ${current}.`,
    );
  }

  const status = nextStatus[action];
  const set: Record<string, unknown> = {
    status,
    updatedBy: actor.id,
    updatedAt: new Date(),
  };

  if (key === "artikel") set.published = status === "published";
  if (status === "published" && !doc.publishedAt) set.publishedAt = new Date();

  const updated = await runtimeModule.model
    .findOneAndUpdate({ _id: id, deletedAt: null }, { $set: set }, { returnDocument: "after" })
    .lean<Record<string, unknown>>();

  if (!updated) throw new ApiError(404, "Konten tidak ditemukan atau sudah dihapus.");

  await writeRevision({
    runtimeModule,
    entityId: id,
    action: "workflow",
    snapshot: updated,
    actor,
  });

  const auditAction = action === "publish" ? "publish" : action === "unpublish" ? "unpublish" : "update";
  await writeAudit({
    actor,
    action: auditAction,
    runtimeModule,
    entityId: id,
    description: `Mengubah status ${runtimeModule.meta.singular.toLowerCase()} dari ${current} ke ${status}.`,
    metadata: { from: current, to: status, workflow: action },
    ctx,
  });

  revalidateContent(runtimeModule.meta, updated);

  return serializeDoc(runtimeModule.meta, updated);
}

export async function listRevisions(key: string, id: string) {
  const runtimeModule = runtime(key);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "ID konten tidak valid.");

  const docs = await RevisionModel.find({
    entityType: runtimeModule.meta.entityType,
    entityId: id,
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  return docs.map((doc) => ({
    id: String(doc._id),
    action: doc.action,
    title: doc.title,
    actorName: doc.actorName,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : "",
  }));
}

export async function restoreRevision(
  key: string,
  id: string,
  revisionId: string,
  actor: Actor,
  ctx?: AuditContext,
) {
  assertModulePermission(actor.role, key, "update");
  if (!can(actor.role, "revisions.restore")) {
    throw new ApiError(403, "Anda tidak memiliki izin memulihkan revisi.");
  }
  const runtimeModule = runtime(key);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(revisionId)) {
    throw new ApiError(400, "ID konten atau revisi tidak valid.");
  }

  const revision = await RevisionModel.findOne({
    _id: revisionId,
    entityType: runtimeModule.meta.entityType,
    entityId: id,
  }).lean();

  if (!revision) throw new ApiError(404, "Revisi tidak ditemukan.");

  const existing = await runtimeModule.model
    .findOne({ _id: id, deletedAt: null })
    .lean<Record<string, unknown>>();

  if (!existing) throw new ApiError(404, "Konten tidak ditemukan atau sudah dihapus.");

  const snapshot = { ...(revision.snapshot as Record<string, unknown>) };

  for (const field of ["_id", "createdAt", "updatedAt", "createdBy", "updatedBy", "deletedAt", "__v", "publishedAt", "published", "status"]) {
    delete snapshot[field];
  }

  if (snapshot.slug && snapshot.slug !== existing.slug) {
    await ensureUniqueSlug(runtimeModule, String(snapshot.slug), id);
  }

  validatePageContent(runtimeModule, { ...existing, ...snapshot });

  const set: Record<string, unknown> = {
    ...snapshot,
    updatedBy: actor.id,
    updatedAt: new Date(),
  };

  const restored = await runtimeModule.model
    .findOneAndUpdate({ _id: id, deletedAt: null }, { $set: set }, { returnDocument: "after" })
    .lean<Record<string, unknown>>();

  if (!restored) throw new ApiError(404, "Konten tidak ditemukan atau sudah dihapus.");

  await writeRevision({
    runtimeModule,
    entityId: id,
    action: "restore",
    snapshot: restored,
    actor,
  });
  await writeAudit({
    actor,
    action: "revert",
    runtimeModule,
    entityId: id,
    description: `Mengembalikan ${runtimeModule.meta.singular.toLowerCase()} ke revisi ${String(revision._id).slice(-6)}.`,
    metadata: { revisionId, revisionAction: revision.action },
    ctx,
  });

  revalidateContent(runtimeModule.meta, restored);

  return serializeDoc(runtimeModule.meta, restored);
}
