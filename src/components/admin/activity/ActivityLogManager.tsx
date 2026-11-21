"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { roleLabels } from "@/lib/auth/permissions";
import {
  actionLabels,
  actionOptions,
  actionTone,
  entityLabels,
} from "@/lib/admin/activity-labels";
import type { AdminRole } from "@/lib/validation/common";

export interface ActivityItem {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  metadata: Record<string, unknown>;
  ip: string;
  createdAt: string;
}

export interface ActivityPageData {
  items: ActivityItem[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
  entityTypes: string[];
}

export interface ActivitySummaryData {
  today: number;
  last7Days: number;
  activeActors: number;
  failedLogins: number;
}

interface ActivityLogManagerProps {
  initial: ActivityPageData;
  summary: ActivitySummaryData;
}

function formatDateTime(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function relativeTime(value: string): string {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.round(hours / 24);
  return `${days} hari lalu`;
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | { ok: boolean; data?: T; error?: string }
    | null;

  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.error ?? "Permintaan gagal.");
  }

  return payload.data as T;
}

export function ActivityLogManager({ initial, summary }: ActivityLogManagerProps) {
  const { showToast, toastView } = useToast();

  const [data, setData] = useState<ActivityPageData>(initial);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [action, setAction] = useState("all");
  const [entity, setEntity] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);

    try {
      const params = new URLSearchParams({
        q: debouncedQ,
        action,
        entity,
        page: String(page),
      });
      const result = await readJson<ActivityPageData>(
        await fetch(`/api/admin/activity?${params.toString()}`, { cache: "no-store" }),
      );
      if (id === requestId.current) setData(result);
    } catch (error) {
      if (id === requestId.current) {
        showToast("error", error instanceof Error ? error.message : "Gagal memuat aktivitas.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [debouncedQ, action, entity, page, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const summaryCards = [
    {
      label: "Aktivitas hari ini",
      value: summary.today,
      icon: Activity,
      tone: "text-royal-700 bg-royal-50",
    },
    {
      label: "7 hari terakhir",
      value: summary.last7Days,
      icon: RefreshCw,
      tone: "text-navy-700 bg-navy-50",
    },
    {
      label: "Admin aktif (30 hari)",
      value: summary.activeActors,
      icon: UserRound,
      tone: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Login gagal (7 hari)",
      value: summary.failedLogins,
      icon: AlertTriangle,
      tone: "text-gold-800 bg-gold-50",
    },
  ];

  return (
    <div className="space-y-5">
      {toastView}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Ringkasan
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Log aktivitas
          </h1>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
            Jejak audit seluruh aksi admin: konten, media, pengaturan, pengguna, dan autentikasi.
            Metadata sensitif seperti password atau token tidak pernah dicatat.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-lg border border-navy-200 px-3.5 py-2.5 text-[11.5px] font-semibold text-navy-900 transition hover:border-royal-300 hover:text-royal-700"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Muat ulang
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-navy-100 bg-white p-4">
              <span className={`grid h-9 w-9 place-items-center rounded-xl ${card.tone}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-2xl font-semibold leading-none text-navy-950">
                {card.value.toLocaleString("id-ID")}
              </p>
              <p className="mt-1.5 text-[10.5px] font-medium text-slate-500">{card.label}</p>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-navy-100 bg-white">
        <div className="flex flex-col gap-3 border-b border-navy-50 p-4 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Cari aktivitas</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              value={q}
              onChange={(event) => {
                setQ(event.target.value);
                setPage(1);
              }}
              placeholder="Cari nama admin, deskripsi, atau ID entitas…"
              className="w-full rounded-lg border border-navy-100 bg-white py-2.5 pl-9 pr-3 text-[12px] text-navy-950 outline-none transition focus:border-royal-300 focus:ring-2 focus:ring-royal-100"
            />
          </label>

          <select
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              setPage(1);
            }}
            aria-label="Filter aksi"
            className="rounded-lg border border-navy-100 bg-white px-3 py-2.5 text-[12px] font-medium text-navy-800"
          >
            <option value="all">Semua aksi</option>
            {actionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            value={entity}
            onChange={(event) => {
              setEntity(event.target.value);
              setPage(1);
            }}
            aria-label="Filter modul"
            className="rounded-lg border border-navy-100 bg-white px-3 py-2.5 text-[12px] font-medium text-navy-800"
          >
            <option value="">Semua modul</option>
            {data.entityTypes.map((type) => (
              <option key={type} value={type}>
                {entityLabels[type] ?? type}
              </option>
            ))}
          </select>
        </div>

        <ul className="divide-y divide-navy-50">
          {data.items.map((entry) => (
            <li key={entry.id} className="px-4 py-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] ${actionTone(entry.action)}`}
                  >
                    {actionLabels[entry.action] ?? entry.action}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] leading-snug text-navy-900">
                      <strong className="font-semibold text-navy-950">{entry.actorName}</strong>
                      <span className="ml-1.5 rounded bg-navy-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em] text-navy-600">
                        {roleLabels[entry.actorRole] ?? entry.actorRole}
                      </span>{" "}
                      <span className="text-slate-600">
                        · {entityLabels[entry.entityType] ?? entry.entityType}
                      </span>
                    </p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600">
                      {entry.description || "—"}
                    </p>
                    {Object.keys(entry.metadata ?? {}).length > 0 ? (
                      <details className="mt-1.5">
                        <summary className="cursor-pointer text-[10.5px] font-semibold text-royal-700 hover:text-royal-800">
                          Lihat metadata
                        </summary>
                        <pre className="mt-1.5 max-h-40 overflow-auto rounded-lg border border-navy-100 bg-mist px-3 py-2 text-[10px] leading-relaxed text-navy-800">
                          {JSON.stringify(entry.metadata, null, 2)}
                        </pre>
                      </details>
                    ) : null}
                  </div>
                </div>

                <div className="shrink-0 text-left text-[10.5px] text-slate-500 sm:text-right">
                  <p className="font-medium text-navy-800" title={formatDateTime(entry.createdAt)}>
                    {relativeTime(entry.createdAt)}
                  </p>
                  <p className="mt-0.5">
                    {formatDateTime(entry.createdAt)}
                    {entry.ip ? ` · ${entry.ip}` : ""}
                  </p>
                </div>
              </div>
            </li>
          ))}

          {data.items.length === 0 ? (
            <li className="px-4 py-14 text-center">
              <ShieldCheck className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-[12px] font-semibold text-navy-900">
                Tidak ada aktivitas yang cocok
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Ubah filter atau kata kunci. Aktivitas baru tercatat otomatis.
              </p>
            </li>
          ) : null}
        </ul>

        <div className="flex items-center justify-between gap-3 border-t border-navy-50 px-4 py-3">
          <p className="text-[11px] text-slate-500">
            {loading ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Memuat…
              </span>
            ) : (
              `${data.total.toLocaleString("id-ID")} catatan · halaman ${data.page} dari ${data.pageCount}`
            )}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-100 px-2.5 py-1.5 text-[11px] font-semibold text-navy-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(data.pageCount, value + 1))}
              disabled={page >= data.pageCount || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-100 px-2.5 py-1.5 text-[11px] font-semibold text-navy-800 disabled:opacity-40"
            >
              Berikutnya
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
