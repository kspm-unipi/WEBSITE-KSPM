"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { StatusBadge } from "./StatusBadge";
import type { ContentListRow } from "@/lib/admin/content-service";
import type { ContentStatus } from "@/lib/validation/common";

interface ContentTableProps {
  moduleKey: string;
  moduleLabel: string;
  rows: ContentListRow[];
  total: number;
  page: number;
  pageCount: number;
  perPage: number;
  query: { q: string; status: string; category: string; period: string; sort: string; order: string };
  categoryOptions?: string[];
  periodOptions?: string[];
  can: { create: boolean; update: boolean; delete: boolean; publish: boolean };
  emptyTitle: string;
}

const statusTabs: { value: string; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "draft", label: "Draft" },
  { value: "review", label: "Review" },
  { value: "published", label: "Terbit" },
  { value: "archived", label: "Arsip" },
];

function formatDate(iso: string) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function ContentTable({
  moduleKey,
  moduleLabel,
  rows,
  total,
  page,
  pageCount,
  perPage,
  query,
  categoryOptions,
  periodOptions,
  can,
  emptyTitle,
}: ContentTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { showToast, toastView } = useToast();

  const [search, setSearch] = useState(query.q);
  const [category, setCategory] = useState(query.category);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; title: string } | null>(null);
  const firstRender = useRef(true);

  const basePath = pathname;

  function hrefWith(overrides: Record<string, string | number | undefined>) {
    const params = new URLSearchParams();
    const merged: Record<string, string | number | undefined> = {
      q: query.q,
      status: query.status,
      category: query.category,
      period: query.period,
      sort: query.sort,
      order: query.order,
      page,
      ...overrides,
    };

    for (const [key, value] of Object.entries(merged)) {
      if (value === undefined || value === "" || value === "all") continue;
      if (key === "page" && value === 1) continue;
      params.set(key, String(value));
    }

    const suffix = params.toString();
    return suffix ? `${basePath}?${suffix}` : basePath;
  }

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      if (search !== query.q) router.replace(hrefWith({ q: search, page: 1 }));
    }, 320);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    if (firstRender.current) return;
    const timer = setTimeout(() => {
      if (category !== query.category) router.replace(hrefWith({ category, page: 1 }));
    }, 320);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  async function postAction(id: string, action: string) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/admin/content/${moduleKey}/${id}/workflow`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = (await response.json()) as { ok: boolean; error?: string };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? "Aksi gagal.");
      }

      showToast("success", "Status konten berhasil diperbarui.");
      router.refresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Aksi gagal.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeContent(id: string) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/admin/content/${moduleKey}/${id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { ok: boolean; error?: string };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? "Gagal menghapus konten.");
      }

      showToast("success", "Konten dihapus (dapat dipulihkan dari revisi oleh Super Admin).");
      router.refresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menghapus konten.");
    } finally {
      setBusyId(null);
      setConfirm(null);
    }
  }

  const rowActions = (row: ContentListRow) => (
    <div className="flex flex-wrap items-center gap-1.5">
      {moduleKey === "halaman" ? (
        <Link
          href={`${basePath}/${row.id}/seksi`}
          className="inline-flex items-center gap-1 rounded-md border border-royal-200 bg-royal-50 px-2 py-1 text-[10.5px] font-semibold text-royal-700 transition hover:bg-royal-100"
        >
          <Layers className="h-3 w-3" aria-hidden="true" />
          Builder
        </Link>
      ) : null}

      {can.update ? (
        <Link
          href={`${basePath}/${row.id}`}
          className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-2 py-1 text-[10.5px] font-semibold text-navy-800 transition hover:border-royal-300 hover:text-royal-700"
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
          Ubah
        </Link>
      ) : null}

      {row.publicHref && row.status === "published" ? (
        <a
          href={row.publicHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-2 py-1 text-[10.5px] font-semibold text-navy-800 transition hover:border-royal-300 hover:text-royal-700"
        >
          <Eye className="h-3 w-3" aria-hidden="true" />
          Lihat
        </a>
      ) : null}

      {can.publish && row.status !== "published" ? (
        <button
          type="button"
          disabled={busyId === row.id}
          onClick={() => postAction(row.id, row.status === "archived" ? "unarchive" : "publish")}
          className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10.5px] font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
          title={row.status === "archived" ? "Pulihkan ke draft" : "Terbitkan"}
        >
          {row.status === "archived" ? (
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-3 w-3" aria-hidden="true" />
          )}
          {row.status === "archived" ? "Pulihkan" : "Terbitkan"}
        </button>
      ) : null}

      {can.update && (row.status === "draft" || row.status === "review") ? (
        <button
          type="button"
          disabled={busyId === row.id}
          onClick={() => postAction(row.id, "submit_review")}
          className="inline-flex items-center gap-1 rounded-md border border-gold-200 bg-gold-50 px-2 py-1 text-[10.5px] font-semibold text-gold-800 transition hover:bg-gold-100 disabled:opacity-50"
          title="Ajukan review"
        >
          <Send className="h-3 w-3" aria-hidden="true" />
          Review
        </button>
      ) : null}

      {can.publish && row.status === "published" ? (
        <button
          type="button"
          disabled={busyId === row.id}
          onClick={() => postAction(row.id, "unpublish")}
          className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-2 py-1 text-[10.5px] font-semibold text-navy-700 transition hover:bg-navy-50 disabled:opacity-50"
          title="Tarik dari publikasi"
        >
          <Archive className="h-3 w-3" aria-hidden="true" />
          Tarik
        </button>
      ) : null}

      {can.publish && row.status !== "archived" ? (
        <button
          type="button"
          disabled={busyId === row.id}
          onClick={() => postAction(row.id, "archive")}
          className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-2 py-1 text-[10.5px] font-semibold text-navy-700 transition hover:bg-navy-50 disabled:opacity-50"
          title="Arsipkan"
        >
          <Archive className="h-3 w-3" aria-hidden="true" />
          Arsip
        </button>
      ) : null}

      {can.delete ? (
        <button
          type="button"
          disabled={busyId === row.id}
          onClick={() => setConfirm({ id: row.id, title: row.title })}
          className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-[10.5px] font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          title="Hapus"
        >
          <Trash2 className="h-3 w-3" aria-hidden="true" />
          Hapus
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-navy-100 bg-white p-4 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Cari ${moduleLabel.toLowerCase()}…`}
            className="w-full rounded-lg border border-navy-200 bg-white py-2.5 pl-9 pr-3 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100"
          />
        </label>

        {categoryOptions && categoryOptions.length > 0 ? (
          <input
            type="text"
            list="category-options"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="Filter kategori"
            className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100 lg:w-44"
          />
        ) : null}

        <datalist id="category-options">
          {(categoryOptions ?? []).map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>

        {periodOptions && periodOptions.length > 0 ? (
          <select
            value={query.period}
            onChange={(event) =>
              router.replace(hrefWith({ period: event.target.value, page: 1 }))
            }
            className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400"
            aria-label="Filter periode"
          >
            <option value="">Semua periode</option>
            {periodOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : null}

        <select
          value={query.sort}
          onChange={(event) => router.replace(hrefWith({ sort: event.target.value, page: 1 }))}
          className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400"
          aria-label="Urutkan"
        >
          <option value="updated">Terakhir diperbarui</option>
          <option value="created">Terbaru dibuat</option>
          <option value="title">Judul A–Z</option>
          {["artikel", "kegiatan", "galeri"].includes(moduleKey) ? (
            <option value="date">Tanggal</option>
          ) : null}
          {["kegiatan", "program-kerja", "pengurus", "galeri", "testimoni", "banner", "halaman"].includes(
            moduleKey,
          ) ? (
            <option value="order">Urutan</option>
          ) : null}
          <option value="published">Tanggal terbit</option>
        </select>

        <select
          value={query.order}
          onChange={(event) => router.replace(hrefWith({ order: event.target.value, page: 1 }))}
          className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400"
          aria-label="Arah urutan"
        >
          <option value="desc">Menurun</option>
          <option value="asc">Menaik</option>
        </select>

        {can.create ? (
          <Link
            href={`${basePath}/baru`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-royal-600"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah
          </Link>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {statusTabs.map((tab) => (
          <Link
            key={tab.value}
            href={hrefWith({ status: tab.value, page: 1 })}
            className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
              query.status === tab.value
                ? "bg-navy-950 text-white"
                : "border border-navy-200 bg-white text-navy-700 hover:border-royal-300"
            }`}
          >
            {tab.label}
          </Link>
        ))}
        <span className="ml-auto text-[11px] text-slate-500">
          {total.toLocaleString("id-ID")} konten
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy-200 bg-white px-6 py-16 text-center">
          <p className="text-[14px] font-semibold text-navy-900">{emptyTitle}</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-slate-500">
            {query.q || query.category || query.status !== "all"
              ? "Tidak ada hasil untuk filter ini. Coba ubah kata kunci atau status."
              : can.create
                ? "Belum ada konten di modul ini. Klik tombol Tambah untuk mulai."
                : "Belum ada konten pada modul ini."}
          </p>
          {can.create && !query.q && !query.category && query.status === "all" ? (
            <Link
              href={`${basePath}/baru`}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-royal-600 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-royal-700"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Buat sekarang
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-navy-100 bg-white md:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-navy-100 bg-navy-50/60 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  <th className="px-4 py-3">Judul</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Diperbarui</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-navy-50 last:border-0">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <p className="max-w-md truncate text-[12.5px] font-semibold text-navy-950">
                          {row.title}
                        </p>
                        {row.featured ? (
                          <span className="rounded bg-gold-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-gold-800">
                            Unggulan
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                        {row.subtitle || row.slug || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={row.status as ContentStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-slate-500">
                      {formatDate(row.updatedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end">{rowActions(row)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {rows.map((row) => (
              <div
                key={row.id}
                className="rounded-xl border border-navy-100 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-navy-950">
                      {row.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                      {row.subtitle || row.slug || "—"} · {formatDate(row.updatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={row.status as ContentStatus} />
                </div>
                <div className="mt-3">{rowActions(row)}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {pageCount > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            Halaman {page} dari {pageCount} · {perPage} per halaman
          </p>
          <div className="flex gap-1.5">
            {page > 1 ? (
              <Link
                href={hrefWith({ page: page - 1 })}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:border-royal-300"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Sebelumnya
              </Link>
            ) : null}
            {page < pageCount ? (
              <Link
                href={hrefWith({ page: page + 1 })}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:border-royal-300"
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Hapus konten ini?"
        description={`"${confirm?.title ?? ""}" akan dihapus dari daftar (soft delete) dan tidak tampil lagi di website publik. Tindakan ini tercatat di log aktivitas.`}
        confirmLabel="Hapus konten"
        busy={Boolean(confirm && busyId === confirm.id)}
        onConfirm={() => confirm && removeContent(confirm.id)}
        onCancel={() => setConfirm(null)}
      />

      {toastView}
    </div>
  );
}
