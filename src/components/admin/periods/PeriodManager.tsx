"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import type {
  LeadershipPeriodListResult,
  LeadershipPeriodListRow,
} from "@/lib/validation/leadership-period";

interface PeriodManagerProps {
  initial: LeadershipPeriodListResult;
  can: { create: boolean; update: boolean; delete: boolean };
}

interface EditorState {
  mode: "create" | "edit";
  id?: string;
  label: string;
  order: string;
  active: boolean;
  published: boolean;
  note: string;
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as
    | {
        ok: boolean;
        data?: T;
        error?: string;
        details?: { fieldErrors?: Record<string, string[]> };
      }
    | null;

  if (!response.ok || !payload?.ok) {
    const detail = payload?.details?.fieldErrors
      ? Object.values(payload.details.fieldErrors).flat()[0]
      : "";
    throw new Error(detail || payload?.error || "Permintaan gagal.");
  }

  return payload.data as T;
}

function emptyEditor(): EditorState {
  return {
    mode: "create",
    label: "",
    order: "0",
    active: false,
    published: true,
    note: "",
  };
}

export function PeriodManager({ initial, can }: PeriodManagerProps) {
  const { showToast, toastView } = useToast();
  const [data, setData] = useState(initial);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorError, setEditorError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<LeadershipPeriodListRow | null>(null);
  const firstRender = useRef(true);
  const requestId = useRef(0);

  async function load(page: number, term: string) {
    const id = ++requestId.current;
    setLoading(true);

    try {
      const params = new URLSearchParams({
        q: term,
        page: String(page),
        perPage: "10",
      });
      const result = await readJson<LeadershipPeriodListResult>(
        await fetch(`/api/admin/leadership-periods?${params.toString()}`, {
          cache: "no-store",
        }),
      );
      if (id === requestId.current) setData(result);
    } catch (error) {
      if (id === requestId.current) {
        showToast("error", error instanceof Error ? error.message : "Gagal memuat periode.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      void load(1, search);
    }, 320);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function openCreate() {
    setEditor(emptyEditor());
    setEditorError("");
  }

  function openEdit(row: LeadershipPeriodListRow) {
    setEditor({
      mode: "edit",
      id: row.id,
      label: row.label,
      order: String(row.order),
      active: row.active,
      published: row.published,
      note: row.note,
    });
    setEditorError("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!editor) return;

    setBusy(true);
    setEditorError("");

    const body = {
      label: editor.label.trim(),
      order: Number(editor.order) || 0,
      active: editor.active,
      published: editor.published,
      note: editor.note.trim(),
    };

    try {
      await readJson<LeadershipPeriodListRow>(
        await fetch(
          editor.mode === "create"
            ? "/api/admin/leadership-periods"
            : `/api/admin/leadership-periods/${editor.id}`,
          {
            method: editor.mode === "create" ? "POST" : "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          },
        ),
      );

      showToast(
        "success",
        editor.mode === "create"
          ? `Periode ${body.label} berhasil ditambahkan.`
          : `Periode ${body.label} berhasil diperbarui.`,
      );
      setEditor(null);
      await load(editor.mode === "create" ? 1 : data.page, search);
    } catch (error) {
      setEditorError(error instanceof Error ? error.message : "Gagal menyimpan periode.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);

    try {
      await readJson<{ id: string; label: string }>(
        await fetch(`/api/admin/leadership-periods/${deleting.id}`, {
          method: "DELETE",
        }),
      );
      showToast("success", `Periode ${deleting.label} telah dihapus.`);
      setDeleting(null);
      await load(data.page, search);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menghapus periode.");
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Manajemen konten
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Periode Kepengurusan
          </h1>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
            Kelola daftar periode. Hanya satu periode yang aktif; mengaktifkan periode
            baru otomatis mengarsipkan periode sebelumnya tanpa menghapus datanya. Periode
            yang masih dipakai tidak dapat dihapus.
          </p>
        </div>

        {can.create ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-royal-600"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah periode
          </button>
        ) : null}
      </div>

      {editor ? (
        <form
          onSubmit={submit}
          className="space-y-4 rounded-2xl border border-royal-200 bg-white p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[14px] font-bold text-navy-950">
                {editor.mode === "create" ? "Tambah periode" : "Ubah periode"}
              </h2>
              <p className="mt-1 text-[11.5px] text-slate-500">
                {editor.mode === "edit"
                  ? "Mengubah nama periode akan memperbarui seluruh pengurus pada periode ini."
                  : "Periode baru dapat dipilih saat menambah atau mengubah pengurus. Hanya satu periode yang boleh aktif."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditor(null)}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-navy-50 hover:text-navy-700"
              aria-label="Tutup form periode"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {editorError ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] font-medium text-red-700">
              {editorError}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[11px] font-semibold text-navy-800">
                Nama periode
              </span>
              <input
                required
                minLength={4}
                maxLength={40}
                value={editor.label}
                onChange={(event) =>
                  setEditor((prev) => (prev ? { ...prev, label: event.target.value } : prev))
                }
                placeholder="2025/2026"
                className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-navy-800">
                Urutan tampil
              </span>
              <input
                type="number"
                min={0}
                max={999}
                value={editor.order}
                onChange={(event) =>
                  setEditor((prev) => (prev ? { ...prev, order: event.target.value } : prev))
                }
                className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100"
              />
              <span className="mt-1 block text-[10.5px] text-slate-500">
                Angka lebih kecil tampil lebih dahulu.
              </span>
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-navy-800">
                Status
              </span>
              <select
                value={editor.active ? "active" : "inactive"}
                onChange={(event) =>
                  setEditor((prev) =>
                    prev ? { ...prev, active: event.target.value === "active" } : prev,
                  )
                }
                className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Arsip</option>
              </select>
              <span className="mt-1 block text-[10.5px] text-slate-500">
                Mengaktifkan periode ini otomatis mengarsipkan periode lain. Hanya satu
                periode aktif pada satu waktu.
              </span>
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-navy-800">
                Publikasi
              </span>
              <select
                value={editor.published ? "published" : "hidden"}
                onChange={(event) =>
                  setEditor((prev) =>
                    prev ? { ...prev, published: event.target.value === "published" } : prev,
                  )
                }
                className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400"
              >
                <option value="published">Terbit di situs</option>
                <option value="hidden">Disembunyikan</option>
              </select>
              <span className="mt-1 block text-[10.5px] text-slate-500">
                Periode yang disembunyikan tidak tampil di Beranda maupun /pengurus.
              </span>
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[11px] font-semibold text-navy-800">
                Catatan <span className="font-normal text-slate-400">(opsional)</span>
              </span>
              <textarea
                value={editor.note}
                onChange={(event) =>
                  setEditor((prev) => (prev ? { ...prev, note: event.target.value } : prev))
                }
                rows={2}
                maxLength={300}
                placeholder="Keterangan singkat periode"
                className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-royal-600 px-4 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-royal-700 disabled:opacity-50"
            >
              {busy ? "Menyimpan…" : "Simpan periode"}
            </button>
            <button
              type="button"
              onClick={() => setEditor(null)}
              className="rounded-lg border border-navy-200 px-4 py-2.5 text-[11.5px] font-semibold text-navy-800 transition hover:border-royal-300"
            >
              Batal
            </button>
          </div>
        </form>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-navy-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari periode…"
            className="w-full rounded-lg border border-navy-200 bg-white py-2.5 pl-9 pr-3 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100"
          />
        </label>
        <span className="text-[11px] text-slate-500">
          {loading ? "Memuat…" : `${data.total.toLocaleString("id-ID")} periode`}
        </span>
      </div>

      {data.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy-200 bg-white px-6 py-14 text-center">
          <p className="text-[14px] font-semibold text-navy-900">Belum ada periode</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-slate-500">
            {search
              ? "Tidak ada periode yang cocok dengan pencarian."
              : "Tambahkan periode kepengurusan untuk mulai mengelompokkan data pengurus."}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-navy-100 bg-white md:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-navy-100 bg-navy-50/60 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  <th className="px-4 py-3">Periode</th>
                  <th className="px-4 py-3">Pengurus</th>
                  <th className="px-4 py-3">Urutan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.id} className="border-b border-navy-50 last:border-0">
                    <td className="px-4 py-3.5">
                      <p className="text-[12.5px] font-semibold text-navy-950">{row.label}</p>
                      <p className="mt-0.5 max-w-md truncate text-[10.5px] text-slate-500">
                        {row.note || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-slate-600">
                      {row.leaderCount} total · {row.publishedCount} terbit
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-slate-600">{row.order}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            row.active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {row.active ? "Aktif" : "Arsip"}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            row.published
                              ? "bg-royal-50 text-royal-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {row.published ? "Terbit" : "Tersembunyi"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={`/admin/pengurus?period=${encodeURIComponent(row.label)}`}
                          className="inline-flex items-center rounded-md border border-navy-200 px-2 py-1 text-[10.5px] font-semibold text-navy-800 transition hover:border-royal-300 hover:text-royal-700"
                        >
                          Pengurus
                        </Link>
                        {can.update ? (
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-2 py-1 text-[10.5px] font-semibold text-navy-800 transition hover:border-royal-300 hover:text-royal-700"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Ubah
                          </button>
                        ) : null}
                        {can.delete ? (
                          <button
                            type="button"
                            onClick={() => setDeleting(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-[10.5px] font-semibold text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Hapus
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {data.items.map((row) => (
              <div key={row.id} className="rounded-xl border border-navy-100 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-navy-950">{row.label}</p>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">
                      {row.leaderCount} pengurus · urutan {row.order}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        row.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {row.active ? "Aktif" : "Arsip"}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        row.published ? "bg-royal-50 text-royal-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {row.published ? "Terbit" : "Tersembunyi"}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Link
                    href={`/admin/pengurus?period=${encodeURIComponent(row.label)}`}
                    className="inline-flex items-center rounded-md border border-navy-200 px-2 py-1 text-[10.5px] font-semibold text-navy-800"
                  >
                    Kelola pengurus
                  </Link>
                  {can.update ? (
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-2 py-1 text-[10.5px] font-semibold text-navy-800"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      Ubah
                    </button>
                  ) : null}
                  {can.delete ? (
                    <button
                      type="button"
                      onClick={() => setDeleting(row)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-[10.5px] font-semibold text-red-600"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Hapus
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {data.pageCount > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            Halaman {data.page} dari {data.pageCount} · {data.perPage} per halaman
          </p>
          <div className="flex gap-1.5">
            {data.page > 1 ? (
              <button
                type="button"
                onClick={() => void load(data.page - 1, search)}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:border-royal-300"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Sebelumnya
              </button>
            ) : null}
            {data.page < data.pageCount ? (
              <button
                type="button"
                onClick={() => void load(data.page + 1, search)}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:border-royal-300"
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus periode ini?"
        description={`Periode "${deleting?.label ?? ""}" hanya dapat dihapus bila tidak lagi dipakai pengurus. Data pengurus tidak akan dihapus oleh tindakan ini.`}
        confirmLabel="Hapus periode"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />

      {toastView}
    </div>
  );
}
