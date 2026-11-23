import "server-only";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { ApiError, parseData } from "@/lib/auth/api";
import { logActivity } from "@/lib/auth/audit";
import { can } from "@/lib/auth/permissions";
import type { Actor, AuditContext } from "@/lib/admin/content-service";
import { connectToDatabase } from "@/lib/mongodb";
import { toPlainValue } from "@/lib/plain";
import {
  normalizeSectionDesign,
  type SectionDesign,
} from "@/lib/section-design";
import { PageModel, type PageDoc } from "@/models/Page";
import { PageSectionModel } from "@/models/PageSection";
import { RevisionModel, type RevisionAction } from "@/models/Revision";
import {
  aboutContentSchema,
  leadershipPageSchema,
  sectionContentSchemas,
  type PageSectionType,
} from "@/lib/validation/pages";
import { mergeAboutContent, mergeLeadershipPage } from "@/lib/cms/pages";
import type { AboutContent, LeadershipPage } from "@content/types";
import type { ContentStatus } from "@/lib/validation/common";
import type { ZodTypeAny } from "zod";

export const buildableSectionTypes = [
  "hero",
  "ticker",
  "about",
  "programs",
  "leadership",
  "events",
  "gallery",
  "articles",
  "testimonials",
  "cta",
] as const;

export type BuildableSectionType = (typeof buildableSectionTypes)[number];

export interface PageDetail {
  id: string;
  slug: string;
  route: string;
  title: string;
  description: string;
  status: ContentStatus;
  isSystem: boolean;
  publishedAt: string;
  seo: { title: string; description: string; image: string; noIndex: boolean };
  editHref: string;
}

export interface SectionRow {
  id: string;
  key: string;
  type: PageSectionType;
  title: string;
  content: unknown;
  design: SectionDesign;
  order: number;
  visible: boolean;
  status: ContentStatus;
  updatedAt: string;
}

function isBuildable(type: string): type is BuildableSectionType {
  return (buildableSectionTypes as readonly string[]).includes(type);
}

function schemaFor(type: PageSectionType): ZodTypeAny {
  return sectionContentSchemas[type] as ZodTypeAny;
}

function slugifyKey(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

function revalidateRoute(route: string) {
  for (const path of new Set([route || "/", "/"])) {
    try {
      revalidatePath(path);
    } catch {
      // di luar konteks request (CLI) revalidate dilewati
    }
  }
}

const SECTION_REVISION_ENTITY = "page_section";

interface SectionSnapshotSource {
  _id: mongoose.Types.ObjectId | string;
  title?: unknown;
  key?: unknown;
  type?: unknown;
  content?: unknown;
  design?: unknown;
  order?: unknown;
  visible?: unknown;
}

async function writeSectionRevision(
  section: SectionSnapshotSource,
  action: RevisionAction,
  actor: Actor,
) {
  await RevisionModel.create({
    entityType: SECTION_REVISION_ENTITY,
    entityId: section._id,
    action,
    title: `Seksi ${String(section.type ?? "")} — ${String(section.title ?? "")}`.slice(0, 200),
    snapshot: {
      title: section.title,
      key: section.key,
      type: section.type,
      content: toPlainValue(section.content ?? {}),
      design: normalizeSectionDesign(section.design),
      order: section.order,
      visible: section.visible,
    },
    changedBy: actor.id,
    actorName: actor.name,
  });
}

export interface SectionRevisionRow {
  id: string;
  action: string;
  title: string;
  actorName: string;
  createdAt: string;
}

async function findActiveSection(pageId: string, sectionId: string) {
  const page = await findPage(pageId);

  if (!mongoose.isValidObjectId(sectionId)) throw new ApiError(400, "ID seksi tidak valid.");

  const section = await PageSectionModel.findOne({
    _id: sectionId,
    pageId: page._id,
    deletedAt: null,
  }).lean();

  if (!section) throw new ApiError(404, "Seksi tidak ditemukan.");

  return { page, section };
}

async function findPage(pageId: string) {
  await connectToDatabase();

  if (!mongoose.isValidObjectId(pageId)) throw new ApiError(400, "ID halaman tidak valid.");

  const page = await PageModel.findOne({ _id: pageId, deletedAt: null }).lean();
  if (!page) throw new ApiError(404, "Halaman tidak ditemukan.");

  return page;
}

export async function getPageDetail(pageId: string): Promise<PageDetail> {
  const page = await findPage(pageId);

  return {
    id: String(page._id),
    slug: page.slug,
    route: page.route,
    title: page.title,
    description: page.description ?? "",
    status: page.status,
    isSystem: Boolean(page.isSystem),
    publishedAt: page.publishedAt ? new Date(page.publishedAt).toISOString() : "",
    seo: {
      title: page.seo?.title ?? "",
      description: page.seo?.description ?? "",
      image: page.seo?.image ?? "",
      noIndex: Boolean(page.seo?.noIndex),
    },
    editHref: `/admin/halaman/${String(page._id)}`,
  };
}

export interface AboutPageEditorData {
  id: string;
  title: string;
  route: string;
  status: ContentStatus;
  publishedAt: string;
  content: AboutContent;
}

/**
 * Data halaman Tentang untuk editor khusus, termasuk konten draft.
 * Nilai yang belum tersimpan diisi dari konten bawaan.
 */
export async function getAboutPageEditorData(): Promise<AboutPageEditorData | null> {
  await connectToDatabase();

  const page = await PageModel.findOne({ slug: "tentang", deletedAt: null })
    .select("title route status publishedAt content")
    .lean<
      Pick<PageDoc, "title" | "route" | "status" | "publishedAt" | "content"> & {
        _id: mongoose.Types.ObjectId;
      }
    >();

  if (!page) return null;

  const parsed = aboutContentSchema.safeParse(page.content ?? {});

  return {
    id: String(page._id),
    title: page.title,
    route: page.route,
    status: page.status,
    publishedAt: page.publishedAt ? new Date(page.publishedAt).toISOString() : "",
    content: mergeAboutContent(parsed.success ? parsed.data : null),
  };
}

export interface LeadershipPageEditorData {
  id: string;
  title: string;
  route: string;
  status: ContentStatus;
  publishedAt: string;
  content: LeadershipPage;
}

/**
 * Data halaman Pengurus untuk editor khusus. Field badge/keterangan periode
 * yang belum tersimpan diisi bawaan agar editor selalu lengkap.
 */
export async function getLeadershipPageEditorData(): Promise<LeadershipPageEditorData | null> {
  await connectToDatabase();

  const page = await PageModel.findOne({ slug: "pengurus", deletedAt: null })
    .select("title route status publishedAt content")
    .lean<
      Pick<PageDoc, "title" | "route" | "status" | "publishedAt" | "content"> & {
        _id: mongoose.Types.ObjectId;
      }
    >();

  if (!page) return null;

  const parsed = leadershipPageSchema.safeParse(page.content ?? {});

  return {
    id: String(page._id),
    title: page.title,
    route: page.route,
    status: page.status,
    publishedAt: page.publishedAt ? new Date(page.publishedAt).toISOString() : "",
    content: mergeLeadershipPage(parsed.success ? parsed.data : null),
  };
}

export async function listPageSections(pageId: string): Promise<SectionRow[]> {
  const page = await findPage(pageId);

  const docs = await PageSectionModel.find({ pageId: page._id, deletedAt: null })
    .sort({ order: 1, createdAt: 1 })
    .lean();

  return docs.map((doc) => ({
    id: String(doc._id),
    key: doc.key,
    type: doc.type,
    title: doc.title,
    content: toPlainValue(doc.content ?? {}),
    design: normalizeSectionDesign(doc.design),
    order: doc.order,
    visible: doc.visible,
    status: doc.status,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : "",
  }));
}

async function uniqueKey(pageSlug: string, base: string) {
  const clean = slugifyKey(base) || "seksi";
  let candidate = clean;
  let counter = 2;

  while (await PageSectionModel.exists({ pageSlug, key: candidate })) {
    candidate = `${clean}-${counter}`;
    counter += 1;
    if (counter > 50) throw new ApiError(409, "Tidak dapat membuat kunci seksi yang unik.");
  }

  return candidate;
}

export async function createPageSection(
  pageId: string,
  input: { type: string; title: string; content?: unknown; design?: unknown },
  actor: Actor,
  ctx?: AuditContext,
): Promise<SectionRow> {
  const page = await findPage(pageId);

  if (!isBuildable(input.type)) {
    throw new ApiError(422, "Tipe seksi tidak dikenal.", {
      fieldErrors: { type: ["Pilih tipe seksi yang tersedia."] },
    });
  }

  const title = input.title.trim();
  if (title.length < 2) {
    throw new ApiError(422, "Judul seksi terlalu pendek.", {
      fieldErrors: { title: ["Judul minimal 2 karakter."] },
    });
  }

  const content = parseData(schemaFor(input.type), input.content ?? {});
  const design = normalizeSectionDesign(input.design);
  const key = await uniqueKey(page.slug, title);
  const last = await PageSectionModel.findOne({ pageId: page._id, deletedAt: null })
    .sort({ order: -1 })
    .select("order")
    .lean();

  const doc = await PageSectionModel.create({
    pageId: page._id,
    pageSlug: page.slug,
    key,
    type: input.type,
    title: title.slice(0, 160),
    content,
    design,
    order: (last?.order ?? -1) + 1,
    visible: true,
    status: "draft",
    createdBy: actor.id,
    updatedBy: actor.id,
    deletedAt: null,
  });

  await logActivity({
    actor,
    action: "create",
    entityType: "page_section",
    entityId: String(doc._id),
    description: `Menambahkan seksi ${input.type} pada halaman ${page.title}.`,
    metadata: { pageSlug: page.slug, key, type: input.type },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  await writeSectionRevision(
    {
      _id: doc._id,
      title: doc.title,
      key: doc.key,
      type: doc.type,
      content: doc.content,
      design: doc.design,
      order: doc.order,
      visible: doc.visible,
    },
    "create",
    actor,
  );

  revalidateRoute(page.route);

  return {
    id: String(doc._id),
    key,
    type: doc.type,
    title: doc.title,
    content: toPlainValue(doc.content ?? {}),
    design: normalizeSectionDesign(doc.design),
    order: doc.order,
    visible: doc.visible,
    status: doc.status,
    updatedAt: new Date().toISOString(),
  };
}

export async function updatePageSection(
  pageId: string,
  sectionId: string,
  input: {
    title?: string;
    content?: unknown;
    design?: unknown;
    visible?: boolean;
    status?: ContentStatus;
  },
  actor: Actor,
  ctx?: AuditContext,
): Promise<SectionRow> {
  const page = await findPage(pageId);

  if (!mongoose.isValidObjectId(sectionId)) throw new ApiError(400, "ID seksi tidak valid.");

  const section = await PageSectionModel.findOne({
    _id: sectionId,
    pageId: page._id,
    deletedAt: null,
  }).lean();
  if (!section) throw new ApiError(404, "Seksi tidak ditemukan.");

  const set: Record<string, unknown> = { updatedBy: actor.id };

  if (input.title !== undefined) {
    const title = input.title.trim();
    if (title.length < 2) {
      throw new ApiError(422, "Judul seksi terlalu pendek.", {
        fieldErrors: { title: ["Judul minimal 2 karakter."] },
      });
    }
    set.title = title.slice(0, 160);
  }

  if (input.content !== undefined) {
    set.content = parseData(schemaFor(section.type), input.content);
  }

  if (input.design !== undefined) {
    set.design = normalizeSectionDesign(input.design);
  }

  if (input.visible !== undefined) set.visible = Boolean(input.visible);

  if (input.status !== undefined) {
    if (!["draft", "published"].includes(input.status)) {
      throw new ApiError(422, "Status seksi hanya boleh draft atau terbit.");
    }
    set.status = input.status;
    if (input.status === "published") {
      set.publishedAt = section.publishedAt ?? new Date();
    }
  }

  const updated = await PageSectionModel.findOneAndUpdate(
    { _id: sectionId, pageId: page._id, deletedAt: null },
    { $set: set },
    { returnDocument: "after" },
  ).lean();

  if (!updated) throw new ApiError(404, "Seksi tidak ditemukan.");

  await logActivity({
    actor,
    action: input.status === "published" ? "publish" : "update",
    entityType: "page_section",
    entityId: sectionId,
    description: `Memperbarui seksi ${updated.type} pada halaman ${page.title}.`,
    metadata: {
      pageSlug: page.slug,
      key: updated.key,
      fields: Object.keys(set).filter((key) => key !== "updatedBy"),
    },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  await writeSectionRevision(
    {
      _id: updated._id,
      title: updated.title,
      key: updated.key,
      type: updated.type,
      content: updated.content,
      design: updated.design,
      order: updated.order,
      visible: updated.visible,
    },
    input.status !== undefined ? "workflow" : "update",
    actor,
  );

  revalidateRoute(page.route);

  return {
    id: String(updated._id),
    key: updated.key,
    type: updated.type,
    title: updated.title,
    content: toPlainValue(updated.content ?? {}),
    design: normalizeSectionDesign(updated.design),
    order: updated.order,
    visible: updated.visible,
    status: updated.status,
    updatedAt: updated.updatedAt ? new Date(updated.updatedAt).toISOString() : "",
  };
}

export async function deletePageSection(
  pageId: string,
  sectionId: string,
  actor: Actor,
  ctx?: AuditContext,
) {
  const page = await findPage(pageId);

  if (!mongoose.isValidObjectId(sectionId)) throw new ApiError(400, "ID seksi tidak valid.");

  const section = await PageSectionModel.findOne({
    _id: sectionId,
    pageId: page._id,
    deletedAt: null,
  }).lean();
  if (!section) throw new ApiError(404, "Seksi tidak ditemukan.");

  await PageSectionModel.updateOne(
    { _id: sectionId },
    { $set: { deletedAt: new Date(), updatedBy: actor.id } },
  );

  await writeSectionRevision(
    {
      _id: section._id,
      title: section.title,
      key: section.key,
      type: section.type,
      content: section.content,
      design: section.design,
      order: section.order,
      visible: section.visible,
    },
    "delete",
    actor,
  );

  await logActivity({
    actor,
    action: "delete",
    entityType: "page_section",
    entityId: sectionId,
    description: `Menghapus seksi ${section.type} dari halaman ${page.title}.`,
    metadata: { pageSlug: page.slug, key: section.key },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidateRoute(page.route);

  return { id: sectionId };
}

export async function reorderPageSections(
  pageId: string,
  ids: string[],
  actor: Actor,
  ctx?: AuditContext,
) {
  const page = await findPage(pageId);

  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(422, "Daftar urutan seksi kosong.");
  }
  if (ids.some((id) => !mongoose.isValidObjectId(id))) {
    throw new ApiError(422, "Daftar urutan berisi ID yang tidak valid.");
  }

  const sections = await PageSectionModel.find({
    pageId: page._id,
    deletedAt: null,
  })
    .select("_id")
    .lean();

  const existing = new Set(sections.map((section) => String(section._id)));
  if (ids.length !== existing.size || ids.some((id) => !existing.has(id))) {
    throw new ApiError(422, "Urutan seksi tidak lengkap atau tidak sesuai halaman ini.");
  }

  await Promise.all(
    ids.map((id, index) =>
      PageSectionModel.updateOne(
        { _id: id, pageId: page._id },
        { $set: { order: index, updatedBy: actor.id } },
      ),
    ),
  );

  await logActivity({
    actor,
    action: "update",
    entityType: "page_section",
    entityId: String(page._id),
    description: `Mengubah urutan ${ids.length} seksi pada halaman ${page.title}.`,
    metadata: { pageSlug: page.slug, order: ids },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidateRoute(page.route);

  return { count: ids.length };
}

export async function listSectionRevisions(
  pageId: string,
  sectionId: string,
): Promise<SectionRevisionRow[]> {
  await findActiveSection(pageId, sectionId);

  const docs = await RevisionModel.find({
    entityType: SECTION_REVISION_ENTITY,
    entityId: sectionId,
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

export async function restoreSectionRevision(
  pageId: string,
  sectionId: string,
  revisionId: string,
  actor: Actor,
  ctx?: AuditContext,
): Promise<SectionRow> {
  if (!can(actor.role, "revisions.restore")) {
    throw new ApiError(403, "Anda tidak memiliki izin memulihkan revisi.");
  }
  if (!mongoose.isValidObjectId(revisionId)) {
    throw new ApiError(400, "ID revisi tidak valid.");
  }

  const { page, section } = await findActiveSection(pageId, sectionId);

  const revision = await RevisionModel.findOne({
    _id: revisionId,
    entityType: SECTION_REVISION_ENTITY,
    entityId: sectionId,
  }).lean();

  if (!revision) throw new ApiError(404, "Revisi seksi tidak ditemukan.");

  const snapshot = (revision.snapshot ?? {}) as Record<string, unknown>;
  const content = parseData(schemaFor(section.type), snapshot.content ?? {});
  const design = normalizeSectionDesign(snapshot.design);
  const rawTitle = typeof snapshot.title === "string" ? snapshot.title.trim() : "";
  const title = rawTitle.length >= 2 ? rawTitle.slice(0, 160) : section.title;
  const visible =
    typeof snapshot.visible === "boolean" ? snapshot.visible : Boolean(section.visible);

  const updated = await PageSectionModel.findOneAndUpdate(
    { _id: sectionId, pageId: page._id, deletedAt: null },
    {
      $set: {
        title,
        content,
        design,
        visible,
        updatedBy: actor.id,
      },
    },
    { returnDocument: "after" },
  ).lean();

  if (!updated) throw new ApiError(404, "Seksi tidak ditemukan atau sudah dihapus.");

  await writeSectionRevision(
    {
      _id: updated._id,
      title: updated.title,
      key: updated.key,
      type: updated.type,
      content: updated.content,
      design: updated.design,
      order: updated.order,
      visible: updated.visible,
    },
    "restore",
    actor,
  );

  await logActivity({
    actor,
    action: "revert",
    entityType: "page_section",
    entityId: sectionId,
    description: `Memulihkan seksi ${updated.type} pada halaman ${page.title} ke revisi ${revisionId.slice(-6)}.`,
    metadata: { pageSlug: page.slug, key: updated.key, revisionId },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidateRoute(page.route);

  return {
    id: String(updated._id),
    key: updated.key,
    type: updated.type,
    title: updated.title,
    content: toPlainValue(updated.content ?? {}),
    design: normalizeSectionDesign(updated.design),
    order: updated.order,
    visible: updated.visible,
    status: updated.status,
    updatedAt: updated.updatedAt ? new Date(updated.updatedAt).toISOString() : "",
  };
}
