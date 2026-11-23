import "server-only";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { ApiError } from "@/lib/auth/api";
import { logActivity } from "@/lib/auth/audit";
import { connectToDatabase } from "@/lib/mongodb";
import type { AdminRole } from "@/lib/validation/common";
import {
  leadershipPeriodQuerySchema,
  type LeadershipPeriodCreateInput,
  type LeadershipPeriodListResult,
  type LeadershipPeriodListRow,
  type LeadershipPeriodOption,
  type LeadershipPeriodQuery,
  type LeadershipPeriodUpdateInput,
} from "@/lib/validation/leadership-period";
import { LeadershipModel } from "@/models/Leadership";
import {
  LeadershipPeriodModel,
  type LeadershipPeriodDoc,
} from "@/models/LeadershipPeriod";
import { SiteSettingsModel } from "@/models/SiteSettings";

export interface PeriodActor {
  id: string;
  name: string;
  role: AdminRole;
}

export interface PeriodAuditContext {
  ip?: string;
  userAgent?: string;
}

interface LeaderCounts {
  count: number;
  published: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function labelRegex(label: string): RegExp {
  return new RegExp(`^${escapeRegex(label)}$`, "i");
}

function stringValue(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return value ? String(value) : "";
}

function serialize(
  doc: LeadershipPeriodDoc & { _id: mongoose.Types.ObjectId },
  counts?: LeaderCounts,
): LeadershipPeriodListRow {
  return {
    id: String(doc._id),
    label: doc.label,
    order: Number(doc.order ?? 0),
    active: doc.active !== false,
    published: doc.published !== false,
    leaderCount: counts?.count ?? 0,
    publishedCount: counts?.published ?? 0,
    note: doc.note ?? "",
    createdAt: stringValue(doc.createdAt),
    updatedAt: stringValue(doc.updatedAt),
  };
}

async function countsFor(labels: string[]): Promise<Map<string, LeaderCounts>> {
  if (labels.length === 0) return new Map();

  const rows = await LeadershipModel.aggregate<{
    _id: string;
    count: number;
    published: number;
  }>([
    { $match: { deletedAt: null, period: { $in: labels } } },
    {
      $group: {
        _id: "$period",
        count: { $sum: 1 },
        published: {
          $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
        },
      },
    },
  ]);

  return new Map(
    rows.map((row) => [row._id, { count: row.count, published: row.published }]),
  );
}

/**
 * Mendaftarkan periode lama yang hanya tersimpan sebagai teks pada data pengurus.
 * Tidak mengubah dokumen pengurus apa pun.
 */
async function linkLegacyPeriodIds(): Promise<void> {
  const needsLink = await LeadershipModel.exists({
    deletedAt: null,
    $or: [{ periodId: { $exists: false } }, { periodId: null }],
  });
  if (!needsLink) return;

  const docs = await LeadershipPeriodModel.find({ deletedAt: null })
    .select("label")
    .lean<(Pick<LeadershipPeriodDoc, "label"> & { _id: mongoose.Types.ObjectId })[]>();

  for (const doc of docs) {
    await LeadershipModel.updateMany(
      {
        period: labelRegex(doc.label),
        deletedAt: null,
        $or: [{ periodId: { $exists: false } }, { periodId: null }],
      },
      { $set: { periodId: doc._id } },
    );
  }
}

export async function syncLegacyLeadershipPeriods(): Promise<number> {
  await connectToDatabase();

  const [rawLabels, docs] = await Promise.all([
    LeadershipModel.distinct("period", { deletedAt: null }),
    LeadershipPeriodModel.find({ deletedAt: null })
      .select("label order")
      .lean<Pick<LeadershipPeriodDoc, "label" | "order">[]>(),
  ]);

  const existing = new Set(docs.map((doc) => doc.label.trim().toLowerCase()));
  const legacy = Array.from(
    new Set(
      rawLabels
        .map((label) => String(label ?? "").trim())
        .filter((label) => label.length > 0),
    ),
  );
  const missing = legacy.filter((label) => !existing.has(label.toLowerCase()));

  if (missing.length > 0) {
    const allLabels = Array.from(
      new Set([...docs.map((doc) => doc.label.trim()), ...missing]),
    ).sort((a, b) => b.localeCompare(a, "id", { numeric: true }));

    await LeadershipPeriodModel.bulkWrite(
      allLabels.map((label, index) => ({
        updateOne: {
          filter: { label: labelRegex(label), deletedAt: null },
          update: {
            $set: { order: index, updatedAt: new Date() },
            $setOnInsert: {
              label,
              /* Registri otomatis tidak boleh mengambil status aktif dari admin. */
              active: false,
              published: true,
              note: "",
              createdBy: null,
              updatedBy: null,
              deletedAt: null,
            },
          },
          upsert: true,
        },
      })),
    );
  }

  await linkLegacyPeriodIds();

  return missing.length;
}

export async function listPeriodOptions(options?: {
  activeOnly?: boolean;
}): Promise<LeadershipPeriodOption[]> {
  await syncLegacyLeadershipPeriods();

  const filter: Record<string, unknown> = { deletedAt: null };
  if (options?.activeOnly) filter.active = true;

  const docs = await LeadershipPeriodModel.find(filter)
    .sort({ order: 1, label: -1 })
    .lean<(LeadershipPeriodDoc & { _id: mongoose.Types.ObjectId })[]>();

  const counts = await countsFor(docs.map((doc) => doc.label));

  return docs.map((doc) => {
    const row = serialize(doc, counts.get(doc.label));
    return {
      id: row.id,
      label: row.label,
      order: row.order,
      active: row.active,
      published: row.published,
      leaderCount: row.leaderCount,
    };
  });
}

export async function listLeadershipPeriods(
  rawQuery: Record<string, string | undefined> | LeadershipPeriodQuery,
): Promise<LeadershipPeriodListResult> {
  await syncLegacyLeadershipPeriods();

  const query = leadershipPeriodQuerySchema.parse(rawQuery);
  const filter: Record<string, unknown> = { deletedAt: null };

  if (query.q) {
    const regex = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [{ label: regex }, { note: regex }];
  }

  const skip = (query.page - 1) * query.perPage;

  const [docs, total] = await Promise.all([
    LeadershipPeriodModel.find(filter)
      .sort({ order: 1, label: -1 })
      .skip(skip)
      .limit(query.perPage)
      .lean<(LeadershipPeriodDoc & { _id: mongoose.Types.ObjectId })[]>(),
    LeadershipPeriodModel.countDocuments(filter),
  ]);

  const counts = await countsFor(docs.map((doc) => doc.label));

  return {
    items: docs.map((doc) => serialize(doc, counts.get(doc.label))),
    total,
    page: query.page,
    perPage: query.perPage,
    pageCount: Math.max(1, Math.ceil(total / query.perPage)),
  };
}

function revalidatePeriodViews(): void {
  for (const path of ["/", "/pengurus", "/tentang", "/admin/pengurus", "/admin/periode"]) {
    try {
      revalidatePath(path);
    } catch {
      // di luar konteks request (CLI) revalidate dilewati
    }
  }
}

async function findPeriod(id: string) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "ID periode tidak valid.");
  }

  const doc = await LeadershipPeriodModel.findOne({
    _id: id,
    deletedAt: null,
  }).lean<(LeadershipPeriodDoc & { _id: mongoose.Types.ObjectId }) | null>();

  if (!doc) throw new ApiError(404, "Periode tidak ditemukan atau sudah dihapus.");
  return doc;
}

async function assertUniqueLabel(label: string, excludeId?: string): Promise<void> {
  const filter: Record<string, unknown> = {
    label: labelRegex(label),
    deletedAt: null,
  };
  if (excludeId) filter._id = { $ne: excludeId };

  if (await LeadershipPeriodModel.exists(filter)) {
    throw new ApiError(
      409,
      `Periode "${label}" sudah terdaftar. Gunakan nama periode lain.`,
      { fieldErrors: { label: ["Nama periode sudah dipakai."] } },
    );
  }
}

async function assertPeriodNotInUse(label: string): Promise<void> {
  const count = await LeadershipModel.countDocuments({
    period: label,
    deletedAt: null,
  });

  if (count > 0) {
    throw new ApiError(
      409,
      `Periode "${label}" masih dipakai oleh ${count} pengurus. Pindahkan pengurus ke periode lain terlebih dahulu.`,
      { leaderCount: count },
    );
  }
}

/**
 * Validasi relasi dipakai saat pengurus dibuat/diubah. Nilai periode lama yang
 * sudah dipakai data pengurus diterima dan otomatis didaftarkan.
 * Mengembalikan referensi periode agar pengurus dapat menyimpan periodId.
 */
export async function assertLeadershipPeriod(
  label: string,
): Promise<{ id: string; label: string }> {
  const value = label.trim();
  if (!value) {
    throw new ApiError(422, "Periode wajib dipilih.", {
      fieldErrors: { period: ["Periode wajib dipilih."] },
    });
  }

  const registered = await LeadershipPeriodModel.findOne({
    label: labelRegex(value),
    deletedAt: null,
  }).lean<(LeadershipPeriodDoc & { _id: mongoose.Types.ObjectId }) | null>();
  if (registered) {
    return { id: String(registered._id), label: registered.label };
  }

  const legacy = await LeadershipModel.exists({
    period: value,
    deletedAt: null,
  });
  if (!legacy) {
    throw new ApiError(
      422,
      "Periode tidak terdaftar. Tambahkan periode melalui menu Periode Kepengurusan.",
      { fieldErrors: { period: ["Periode tidak terdaftar."] } },
    );
  }

  const last = await LeadershipPeriodModel.findOne({ deletedAt: null })
    .sort({ order: -1 })
    .select("order")
    .lean<{ order?: number } | null>();

  const doc = await LeadershipPeriodModel.findOneAndUpdate(
    { label: labelRegex(value), deletedAt: null },
    {
      $setOnInsert: {
        label: value,
        order: Number(last?.order ?? -1) + 1,
        active: false,
        published: true,
        note: "",
        deletedAt: null,
      },
    },
    { upsert: true, returnDocument: "after" },
  ).lean<(LeadershipPeriodDoc & { _id: mongoose.Types.ObjectId }) | null>();

  if (!doc) {
    throw new ApiError(500, "Gagal mendaftarkan periode pengurus.");
  }

  return { id: String(doc._id), label: doc.label };
}

export async function createLeadershipPeriod(
  input: LeadershipPeriodCreateInput,
  actor: PeriodActor,
  ctx?: PeriodAuditContext,
): Promise<LeadershipPeriodListRow> {
  await connectToDatabase();
  await assertUniqueLabel(input.label);

  const doc = await LeadershipPeriodModel.create({
    label: input.label,
    order: input.order ?? 0,
    active: input.active ?? false,
    published: input.published ?? true,
    note: input.note ?? "",
    deletedAt: null,
    createdBy: actor.id,
    updatedBy: actor.id,
  });

  if (doc.active) {
    await LeadershipPeriodModel.updateMany(
      { _id: { $ne: doc._id }, deletedAt: null, active: true },
      { $set: { active: false, updatedBy: actor.id } },
    );
  }

  await logActivity({
    actor,
    action: "create",
    entityType: "leadership_period",
    entityId: String(doc._id),
    description: `Menambahkan periode kepengurusan ${input.label}.`,
    metadata: {
      label: input.label,
      order: input.order,
      active: doc.active,
      published: doc.published,
    },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidatePeriodViews();

  return serialize(doc.toObject() as LeadershipPeriodDoc & { _id: mongoose.Types.ObjectId });
}

export async function updateLeadershipPeriod(
  id: string,
  input: LeadershipPeriodUpdateInput,
  actor: PeriodActor,
  ctx?: PeriodAuditContext,
): Promise<LeadershipPeriodListRow> {
  await connectToDatabase();
  const existing = await findPeriod(id);

  if (Object.keys(input).length === 0) {
    throw new ApiError(422, "Tidak ada perubahan yang dikirim.");
  }

  const nextLabel = input.label ?? existing.label;
  const labelChanged = nextLabel !== existing.label;

  if (labelChanged) {
    await assertUniqueLabel(nextLabel, id);
  }

  const update: Record<string, unknown> = { updatedBy: actor.id };
  if (input.label !== undefined) update.label = nextLabel;
  if (input.order !== undefined) update.order = input.order;
  if (input.active !== undefined) update.active = input.active;
  if (input.published !== undefined) update.published = input.published;
  if (input.note !== undefined) update.note = input.note;

  const updated = await LeadershipPeriodModel.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: update },
    { returnDocument: "after" },
  ).lean<(LeadershipPeriodDoc & { _id: mongoose.Types.ObjectId }) | null>();

  if (!updated) throw new ApiError(404, "Periode tidak ditemukan atau sudah dihapus.");

  /* Satu periode aktif: mengaktifkan periode ini mengarsipkan periode lain. */
  let archived = 0;
  if (input.active === true) {
    const result = await LeadershipPeriodModel.updateMany(
      { _id: { $ne: id }, deletedAt: null, active: true },
      { $set: { active: false, updatedBy: actor.id } },
    );
    archived = result.modifiedCount ?? 0;
  }

  let movedLeaders = 0;

  if (labelChanged) {
    const result = await LeadershipModel.updateMany(
      { period: existing.label },
      { $set: { period: nextLabel, periodId: updated._id, updatedBy: actor.id } },
    );
    movedLeaders = result.modifiedCount ?? 0;

    await SiteSettingsModel.updateOne(
      { key: "global", period: existing.label },
      { $set: { period: nextLabel, updatedBy: actor.id } },
    );
  }

  await logActivity({
    actor,
    action: "update",
    entityType: "leadership_period",
    entityId: id,
    description: labelChanged
      ? `Mengubah periode ${existing.label} menjadi ${nextLabel}.`
      : `Memperbarui periode ${nextLabel}.`,
    metadata: {
      from: existing.label,
      to: nextLabel,
      active: updated.active,
      published: updated.published,
      order: updated.order,
      movedLeaders,
      archivedPeriods: archived,
    },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidatePeriodViews();

  const counts = await countsFor([updated.label]);
  return serialize(updated, counts.get(updated.label));
}

export async function deleteLeadershipPeriod(
  id: string,
  actor: PeriodActor,
  ctx?: PeriodAuditContext,
): Promise<{ id: string; label: string }> {
  await connectToDatabase();
  const existing = await findPeriod(id);

  await assertPeriodNotInUse(existing.label);

  await LeadershipPeriodModel.updateOne(
    { _id: id, deletedAt: null },
    { $set: { deletedAt: new Date(), updatedBy: actor.id } },
  );

  await logActivity({
    actor,
    action: "delete",
    entityType: "leadership_period",
    entityId: id,
    description: `Menghapus periode kepengurusan ${existing.label}.`,
    metadata: { label: existing.label },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidatePeriodViews();

  return { id, label: existing.label };
}
