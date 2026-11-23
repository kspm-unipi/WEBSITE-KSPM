import "server-only";
import type { Leader } from "@content/types";
import { leaders as fallbackLeaders } from "@content/02-LEADERSHIP/team";
import { connectToDatabase } from "../mongodb";
import { hasNoDocuments } from "./fallback";
import { LeadershipModel, type LeadershipDoc } from "@/models/Leadership";
import {
  LeadershipPeriodModel,
  type LeadershipPeriodDoc,
} from "@/models/LeadershipPeriod";

function toLeader(doc: LeadershipDoc): Leader {
  return {
    id: doc.slug,
    name: doc.name,
    role: doc.role,
    division: doc.division,
    photo: doc.photo,
    period: doc.period.trim(),
    order: doc.order,
    bio: doc.bio ?? "",
    instagram: doc.instagram || undefined,
  };
}

function fallbackPeriods(): string[] {
  return Array.from(
    new Set(fallbackLeaders.map((leader) => leader.period).filter(Boolean)),
  ).sort((a, b) => b.localeCompare(a, "id", { numeric: true }));
}

/** Tahun akhir label periode, dipakai untuk mengurutkan periode terbaru dulu. */
export function periodEndYear(label: string): number {
  const years = label.match(/(?:19|20)\d{2}/g);
  if (!years || years.length === 0) return Number.NEGATIVE_INFINITY;
  return Number(years[years.length - 1]);
}

function newestFirst(a: string, b: string): number {
  const byYear = periodEndYear(b) - periodEndYear(a);
  if (Number.isFinite(byYear) && byYear !== 0) return byYear;
  return b.localeCompare(a, "id", { numeric: true });
}

export async function getLeaders(): Promise<Leader[]> {
  try {
    await connectToDatabase();
    const docs = await LeadershipModel.find({
      deletedAt: null,
      status: "published",
    })
      .sort({ order: 1 })
      .lean<LeadershipDoc[]>();

    if (docs.length > 0) return docs.map(toLeader);
    if (!(await hasNoDocuments(LeadershipModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackLeaders;
}

/**
 * Daftar periode yang memiliki pengurus terbit. Periode nonaktif tetap tampil
 * agar arsip pengurus lama dapat dilihat tanpa mencampur periode lain.
 */
export async function getLeadershipPeriods(): Promise<string[]> {
  try {
    await connectToDatabase();

    const [periodDocs, rawPublished] = await Promise.all([
      LeadershipPeriodModel.find({ deletedAt: null })
        .sort({ order: 1, label: -1 })
        .lean<Pick<LeadershipPeriodDoc, "label" | "published">[]>(),
      LeadershipModel.distinct("period", {
        deletedAt: null,
        status: "published",
      }),
    ]);

    const published = Array.from(
      new Set(
        rawPublished
          .map((label) => String(label ?? "").trim())
          .filter((label) => label.length > 0),
      ),
    );
    const publishedSet = new Set(published);

    const ordered: string[] = [];
    const seen = new Set<string>();

    for (const doc of periodDocs) {
      const label = doc.label.trim();
      if (!label || seen.has(label)) continue;
      seen.add(label);
      if (doc.published === false || !publishedSet.has(label)) continue;
      ordered.push(label);
    }

    const extras = published.filter((label) => !seen.has(label)).sort(newestFirst);

    if (ordered.length > 0 || extras.length > 0) {
      return [...ordered, ...extras];
    }

    if (!(await hasNoDocuments(LeadershipModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackPeriods();
}

export interface LeadershipPeriodSummary {
  label: string;
  order: number;
  active: boolean;
  leaderCount: number;
}

function fallbackPeriodSummaries(): LeadershipPeriodSummary[] {
  const counts = new Map<string, number>();
  for (const leader of fallbackLeaders) {
    const label = leader.period?.trim();
    if (!label) continue;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort(([a], [b]) => b.localeCompare(a, "id", { numeric: true }))
    .map(([label, leaderCount], index) => ({
      label,
      order: index,
      active: true,
      leaderCount,
    }));
}

/**
 * Ringkasan semua periode yang boleh tampil di /pengurus. Periode aktif tetap
 * tampil walau belum punya pengurus (mis. periode baru), sedangkan periode
 * arsip hanya tampil jika masih menyimpan pengurus.
 */
export async function getLeadershipPeriodSummaries(): Promise<LeadershipPeriodSummary[]> {
  try {
    await connectToDatabase();

    const [periodDocs, publishedLabels, countRows] = await Promise.all([
      LeadershipPeriodModel.find({ deletedAt: null })
        .sort({ order: 1, label: -1 })
        .lean<Pick<LeadershipPeriodDoc, "label" | "order" | "active" | "published">[]>(),
      LeadershipModel.distinct("period", {
        deletedAt: null,
        status: "published",
      }),
      LeadershipModel.aggregate<{ _id: string; count: number }>([
        { $match: { deletedAt: null, status: "published" } },
        { $group: { _id: "$period", count: { $sum: 1 } } },
      ]),
    ]);

    const counts = new Map(
      countRows.map((row) => [String(row._id ?? "").trim(), row.count]),
    );
    const published = Array.from(
      new Set(
        publishedLabels
          .map((label) => String(label ?? "").trim())
          .filter((label) => label.length > 0),
      ),
    );

    const registered = new Set(periodDocs.map((doc) => doc.label.trim()));
    const publicDocs = periodDocs.filter((doc) => doc.published !== false);
    const extras = published
      .filter((label) => !registered.has(label))
      .sort(newestFirst);
    const maxOrder = periodDocs.reduce(
      (max, doc) => Math.max(max, Number(doc.order ?? 0)),
      -1,
    );

    const rows: LeadershipPeriodSummary[] = [
      ...publicDocs.map((doc) => {
        const label = doc.label.trim();
        return {
          label,
          order: Number(doc.order ?? 0),
          active: doc.active !== false,
          leaderCount: counts.get(label) ?? 0,
        };
      }),
      ...extras.map((label, index) => ({
        label,
        order: maxOrder + 1 + index,
        active: true,
        leaderCount: counts.get(label) ?? 0,
      })),
    ];

    if (rows.length > 0) {
      return rows.filter((row) => row.active || row.leaderCount > 0);
    }

    if (!(await hasNoDocuments(LeadershipModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackPeriodSummaries();
}

export interface LeadershipShowcase {
  period: LeadershipPeriodSummary;
  leaders: Leader[];
}

/**
 * Data Beranda: hanya periode aktif (terbaru bila ada lebih dari satu).
 * Tanpa periode aktif, Beranda tidak menampilkan data pengurus agar arsip
 * tidak tercampur dengan periode yang sedang berjalan.
 */
export async function getActiveLeadershipShowcase(
  limit = 12,
): Promise<LeadershipShowcase | null> {
  const [periods, leaders] = await Promise.all([
    getLeadershipPeriodSummaries(),
    getLeaders(),
  ]);

  if (periods.length === 0) return null;

  const chosen = periods
    .filter((item) => item.active)
    .sort((a, b) => newestFirst(a.label, b.label))[0];

  if (!chosen) return null;

  const preview = leaders
    .filter((leader) => leader.period === chosen.label)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "id"))
    .slice(0, limit);

  return { period: chosen, leaders: preview };
}

export async function getFeaturedLeaders(limit = 4): Promise<Leader[]> {
  const showcase = await getActiveLeadershipShowcase(limit);
  return showcase?.leaders ?? [];
}
