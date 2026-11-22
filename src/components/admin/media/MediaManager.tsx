"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  FolderPlus,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";

export interface MediaItemRow {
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

export interface MediaListResult {
  items: MediaItemRow[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
  folders: string[];
  formats: string[];
}

export interface MediaReference {
  module: string;
  label: string;
  title: string;
  href: string;
  field: string;
}

interface MediaManagerProps {
  initial: MediaListResult;
  can: { upload: boolean; update: boolean; delete: boolean };
}

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/svg+xml"];

function formatBytes(bytes: number): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | { ok: boolean; data?: T; error?: string; details?: unknown }
    | null;

  if (!response.ok || !payload?.ok) {
    const error = new Error(payload?.error ?? "Permintaan gagal.") as Error & {
      status?: number;
      details?: unknown;
    };
    error.status = response.status;
    error.details = payload?.details;
    throw error;
  }

  return payload.data as T;
}

export function MediaManager({ initial, can }: MediaManagerProps) {
  const { showToast, toastView } = useToast();

  const [data, setData] = useState<MediaListResult>(initial);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [folder, setFolder] = useState("");
  const [format, setFormat] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploadFolder, setUploadFolder] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const [folderModal, setFolderModal] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [folderBusy, setFolderBusy] = useState(false);

  const [editing, setEditing] = useState<MediaItemRow | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editName, setEditName] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");

  const [deleting, setDeleting] = useState<MediaItemRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [references, setReferences] = useState<MediaReference[] | null>(null);
  const [referencesBusy, setReferencesBusy] = useState(false);
  const [forceAck, setForceAck] = useState(false);
  const [copiedId, setCopiedId] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 320);
    return () => clearTimeout(timer);
  }, [q]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedQ) params.set("q", debouncedQ);
      if (folder) params.set("folder", folder);
      if (format) params.set("format", format);
      params.set("page", String(page));
      const result = await readJson<MediaListResult>(
        await fetch(`/api/admin/media?${params.toString()}`, { cache: "no-store" }),
      );
      if (id === requestId.current) {
        setData(result);
        if (result.page !== page) setPage(result.page);
      }
    } catch (error) {
      if (id === requestId.current) {
        showToast("error", error instanceof Error ? error.message : "Gagal memuat media.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [debouncedQ, folder, format, page, showToast]);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, folder, format]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list);
    const rejected: string[] = [];

    const valid = incoming.filter((file) => {
      if (!ALLOWED.includes(file.type)) {
        rejected.push(`${file.name} (tipe tidak didukung)`);
        return false;
      }
      if (file.size > MAX_BYTES) {
        rejected.push(`${file.name} (lebih dari 8 MB)`);
        return false;
      }
      return true;
    });

    if (rejected.length > 0) {
      showToast("error", `Berkas dilewati: ${rejected.join(", ")}.`);
    }

    setFiles((prev) => {
      const existing = new Set(prev.map((file) => `${file.name}:${file.size}`));
      const merged = [...prev];
      for (const file of valid) {
        if (!existing.has(`${file.name}:${file.size}`)) merged.push(file);
      }
      return merged.slice(0, 10);
    });
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    addFiles(event.target.files);
    event.target.value = "";
  }

  async function submitUpload() {
    if (files.length === 0) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.set("folder", uploadFolder.trim());
      for (const file of files) form.append("files", file);

      const result = await readJson<{ items: MediaItemRow[] }>(
        await fetch("/api/admin/media/upload", { method: "POST", body: form }),
      );

      showToast("success", `${result.items.length} media berhasil diunggah.`);
      setFiles([]);
      setUploadOpen(false);
      setPage(1);
      await load();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Unggahan gagal.");
    } finally {
      setUploading(false);
    }
  }

  async function submitFolder() {
    const name = folderName.trim();
    if (!name) return;
    setFolderBusy(true);
    try {
      await readJson(
        await fetch("/api/admin/media/folders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        }),
      );
      showToast("success", `Folder "${name}" dibuat.`);
      setFolderModal(false);
      setFolderName("");
      setUploadFolder(name);
      await load();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal membuat folder.");
    } finally {
      setFolderBusy(false);
    }
  }

  function openEdit(item: MediaItemRow) {
    setEditing(item);
    setEditAlt(item.alt);
    setEditCaption(item.caption);
    setEditName(item.filename);
    setEditError("");
  }

  async function saveEdit() {
    if (!editing) return;
    setEditBusy(true);
    setEditError("");
    try {
      const body: Record<string, string> = { alt: editAlt, caption: editCaption };
      if (editName.trim() && editName.trim() !== editing.filename) {
        body.filename = editName.trim();
      }

      const result = await readJson<{ filename: string; secureUrl: string }>(
        await fetch(`/api/admin/media/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );

      setData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                alt: editAlt,
                caption: editCaption,
                filename: result.filename,
                secureUrl: result.secureUrl,
              }
            : item,
        ),
      }));
      showToast("success", "Metadata media diperbarui.");
      setEditing(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Gagal menyimpan.";
      setEditError(message);
    } finally {
      setEditBusy(false);
    }
  }

  async function startDelete(item: MediaItemRow) {
    setDeleting(item);
    setReferences(null);
    setForceAck(false);
    setReferencesBusy(true);
    try {
      const result = await readJson<{ references: MediaReference[] }>(
        await fetch(`/api/admin/media/${item.id}/references`, { cache: "no-store" }),
      );
      setReferences(result.references);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal memeriksa referensi.");
      setDeleting(null);
    } finally {
      setReferencesBusy(false);
    }
  }

  async function confirmDelete(force: boolean) {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await readJson(
        await fetch(`/api/admin/media/${deleting.id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ force }),
        }),
      );
      showToast("success", "Media dihapus dari Cloudinary.");
      setDeleting(null);
      setReferences(null);
      await load();
    } catch (error) {
      const status = (error as Error & { status?: number }).status;
      const details = (error as Error & { details?: { references?: MediaReference[] } }).details;
      if (status === 409 && details?.references) {
        setReferences(details.references);
      }
      showToast("error", error instanceof Error ? error.message : "Gagal menghapus media.");
    } finally {
      setDeleteBusy(false);
    }
  }

  async function copyUrl(item: MediaItemRow) {
    try {
      await navigator.clipboard.writeText(item.secureUrl);
      setCopiedId(item.id);
      showToast("success", "URL media disalin.");
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      showToast("error", "Peramban menolak akses papan klip. Salin manual dari kolom URL.");
    }
  }

  const deleteHasReferences = (references?.length ?? 0) > 0;

  return (
    <div className="space-y-5">
      {toastView}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Pustaka aset
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Media
          </h1>
          <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
            Gambar disimpan di Cloudinary dan dioptimalkan otomatis. Unggahan diproses di server
            sehingga API Secret tidak pernah dikirim ke peramban.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-mist disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Muat ulang
          </button>
          {can.upload ? (
            <>
              <button
                type="button"
                onClick={() => setFolderModal(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-mist"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Folder baru
              </button>
              <button
                type="button"
                onClick={() => setUploadOpen((value) => !value)}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-royal-600"
              >
                <Upload className="h-3.5 w-3.5" />
                Unggah media
              </button>
            </>
          ) : null}
        </div>
      </div>

      {uploadOpen && can.upload ? (
        <div className="rounded-2xl border border-royal-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-bold text-navy-950">Unggah gambar baru</h2>
            <button
              type="button"
              onClick={() => {
                setUploadOpen(false);
                setFiles([]);
              }}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-navy-50 hover:text-navy-700"
              aria-label="Tutup panel unggah"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`mt-3 rounded-xl border-2 border-dashed p-6 text-center transition ${
              dragging ? "border-royal-400 bg-royal-50" : "border-navy-200 bg-mist/60"
            }`}
          >
            <ImageIcon className="mx-auto h-7 w-7 text-royal-400" aria-hidden="true" />
            <p className="mt-2 text-[12px] font-semibold text-navy-900">
              Tarik berkas ke sini atau pilih dari perangkat
            </p>
            <p className="mt-1 text-[10.5px] text-slate-500">
              JPG, PNG, WebP, GIF, AVIF, atau SVG. Maksimal 8 MB per berkas, 10 berkas sekaligus.
              SVG disimpan sebagai PNG.
            </p>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-royal-300 px-3 py-2 text-[11.5px] font-semibold text-royal-700 transition hover:bg-royal-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Pilih berkas
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={ALLOWED.join(",")}
              multiple
              onChange={onPick}
              className="hidden"
            />
          </div>

          {files.length > 0 ? (
            <ul className="mt-3 divide-y divide-navy-100 rounded-xl border border-navy-100">
              {files.map((file) => (
                <li key={`${file.name}:${file.size}`} className="flex items-center gap-3 px-3 py-2">
                  <ImageIcon className="h-4 w-4 shrink-0 text-royal-500" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-semibold text-navy-900">{file.name}</p>
                    <p className="text-[10px] text-slate-500">{formatBytes(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((entry) => entry !== file))}
                    className="rounded p-1 text-slate-400 transition hover:text-red-600"
                    aria-label={`Hapus ${file.name} dari daftar`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                Folder penyimpanan
              </span>
              <input
                type="text"
                value={uploadFolder}
                onChange={(event) => setUploadFolder(event.target.value)}
                list="media-folder-options"
                placeholder="kspm-unipi/news"
                className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12px] outline-none focus:border-royal-400"
              />
              <datalist id="media-folder-options">
                {data.folders.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </label>
            <button
              type="button"
              onClick={() => void submitUpload()}
              disabled={uploading || files.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-royal-600 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-royal-700 disabled:opacity-60"
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {uploading ? "Mengunggah…" : `Unggah ${files.length || ""}`}
            </button>
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl border border-navy-100 bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Cari media</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Cari nama, nama asli, alt, atau public ID…"
              className="w-full rounded-lg border border-navy-200 bg-white py-2.5 pl-9 pr-3 text-[12px] outline-none focus:border-royal-400"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={folder}
              onChange={(event) => setFolder(event.target.value)}
              className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12px] text-navy-800 outline-none focus:border-royal-400"
              aria-label="Filter folder"
            >
              <option value="">Semua folder</option>
              {data.folders.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <select
              value={format}
              onChange={(event) => setFormat(event.target.value)}
              className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12px] text-navy-800 outline-none focus:border-royal-400"
              aria-label="Filter format"
            >
              <option value="">Semua format</option>
              {data.formats.map((option) => (
                <option key={option} value={option}>
                  {option.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="mt-2 px-1 text-[10.5px] text-slate-500">
          {data.total} aset ditemukan
          {loading ? " • memuat…" : ""}
        </p>
      </div>

      {data.items.length === 0 && !loading ? (
        <div className="rounded-2xl border border-dashed border-navy-200 bg-white p-10 text-center">
          <ImageIcon className="mx-auto h-8 w-8 text-navy-300" aria-hidden="true" />
          <p className="mt-3 text-[13px] font-semibold text-navy-900">Belum ada media</p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {debouncedQ || folder || format
              ? "Tidak ada aset yang cocok dengan filter. Coba kata kunci lain."
              : "Unggah gambar pertama untuk mulai membangun pustaka aset."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {data.items.map((item) => (
            <article
              key={item.id}
              className="group overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm transition hover:border-royal-200 hover:shadow-md"
            >
              <div className="relative aspect-[4/3] bg-navy-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.secureUrl}
                  alt={item.alt || item.originalName}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2 top-2 rounded-md bg-navy-950/70 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                  {item.format}
                </span>
              </div>
              <div className="space-y-1 p-2.5">
                <p className="truncate text-[11.5px] font-semibold text-navy-950" title={item.filename}>
                  {item.filename}
                </p>
                <p className="truncate text-[10px] text-slate-500">
                  {item.width && item.height ? `${item.width}×${item.height} • ` : ""}
                  {formatBytes(item.bytes)} • {formatDate(item.createdAt)}
                </p>
                <p className="truncate text-[9.5px] text-slate-400" title={item.folder || "Tanpa folder"}>
                  {item.folder || "Tanpa folder"}
                </p>
                <div className="flex items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => void copyUrl(item)}
                    className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-1.5 py-1 text-[9.5px] font-semibold text-navy-700 transition hover:bg-mist"
                    title="Salin URL"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    URL
                  </button>
                  {can.update ? (
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-1.5 py-1 text-[9.5px] font-semibold text-navy-700 transition hover:bg-mist"
                      title="Ubah metadata"
                    >
                      <Pencil className="h-3 w-3" />
                      Ubah
                    </button>
                  ) : null}
                  {can.delete ? (
                    <button
                      type="button"
                      onClick={() => void startDelete(item)}
                      className="ml-auto inline-flex items-center gap-1 rounded-md border border-red-100 px-1.5 py-1 text-[9.5px] font-semibold text-red-600 transition hover:bg-red-50"
                      title="Hapus media"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {data.pageCount > 1 ? (
        <div className="flex items-center justify-between rounded-xl border border-navy-100 bg-white px-3 py-2">
          <p className="text-[10.5px] text-slate-500">
            Halaman {data.page} dari {data.pageCount}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={data.page <= 1 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-200 px-2.5 py-1.5 text-[10.5px] font-semibold text-navy-800 transition hover:bg-mist disabled:opacity-50"
            >
              <ChevronLeft className="h-3 w-3" />
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(data.pageCount, value + 1))}
              disabled={data.page >= data.pageCount || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-navy-200 px-2.5 py-1.5 text-[10.5px] font-semibold text-navy-800 transition hover:bg-mist disabled:opacity-50"
            >
              Berikutnya
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      ) : null}

      {folderModal ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="folder-modal-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 id="folder-modal-title" className="text-[14px] font-bold text-navy-950">
                Folder baru
              </h2>
              <button
                type="button"
                onClick={() => setFolderModal(false)}
                className="rounded p-1 text-slate-400 hover:text-navy-700"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Folder dibuat di Cloudinary, misalnya <code>kspm-unipi/kegiatan/2026</code>.
            </p>
            <input
              type="text"
              value={folderName}
              onChange={(event) => setFolderName(event.target.value)}
              placeholder="kspm-unipi/kegiatan"
              className="mt-3 w-full rounded-lg border border-navy-200 px-3 py-2.5 text-[12px] outline-none focus:border-royal-400"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFolderModal(false)}
                className="rounded-lg border border-navy-200 px-3.5 py-2 text-[11.5px] font-semibold text-navy-800 hover:bg-navy-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void submitFolder()}
                disabled={folderBusy || folderName.trim().length < 2}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-950 px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-royal-600 disabled:opacity-60"
              >
                {folderBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderPlus className="h-3.5 w-3.5" />}
                Buat folder
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editing ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="media-edit-title"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
              <h2 id="media-edit-title" className="text-[13.5px] font-bold text-navy-950">
                Metadata media
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded p-1 text-slate-400 hover:text-navy-700"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-[140px_1fr]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={editing.secureUrl}
                alt={editing.alt || editing.originalName}
                className="h-28 w-full rounded-lg border border-navy-100 object-cover sm:h-auto"
              />
              <div className="space-y-3">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Nama berkas (tanpa ekstensi)
                  </span>
                  <input
                    type="text"
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    className="w-full rounded-lg border border-navy-200 px-2.5 py-2 text-[12px] outline-none focus:border-royal-400"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Alt text (aksesibilitas & SEO)
                  </span>
                  <input
                    type="text"
                    value={editAlt}
                    maxLength={300}
                    onChange={(event) => setEditAlt(event.target.value)}
                    className="w-full rounded-lg border border-navy-200 px-2.5 py-2 text-[12px] outline-none focus:border-royal-400"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Keterangan
                  </span>
                  <textarea
                    value={editCaption}
                    maxLength={600}
                    rows={2}
                    onChange={(event) => setEditCaption(event.target.value)}
                    className="w-full rounded-lg border border-navy-200 px-2.5 py-2 text-[12px] outline-none focus:border-royal-400"
                  />
                </label>
                <div className="rounded-lg bg-mist px-2.5 py-2">
                  <p className="text-[9.5px] font-semibold uppercase tracking-wide text-slate-500">
                    URL
                  </p>
                  <p className="break-all text-[10.5px] text-navy-800">{editing.secureUrl}</p>
                </div>
                {editError ? (
                  <p className="rounded-lg bg-red-50 px-2.5 py-2 text-[11px] font-semibold text-red-700">
                    {editError}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-navy-100 bg-mist/50 px-5 py-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-navy-200 bg-white px-3.5 py-2 text-[11.5px] font-semibold text-navy-800 hover:bg-navy-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void saveEdit()}
                disabled={editBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-950 px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-royal-600 disabled:opacity-60"
              >
                {editBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Simpan perubahan
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleting && !referencesBusy && !deleteHasReferences ? (
        <ConfirmDialog
          open
          title="Hapus media ini?"
          description={`Berkas "${deleting.filename}" akan dihapus permanen dari Cloudinary dan pustaka media. Tindakan ini tidak dapat dibatalkan.`}
          confirmLabel="Hapus permanen"
          busy={deleteBusy || referencesBusy}
          onConfirm={() => void confirmDelete(false)}
          onCancel={() => setDeleting(null)}
        />
      ) : null}

      {deleting && !referencesBusy && deleteHasReferences ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="media-reference-title"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
              <h2 id="media-reference-title" className="text-[13.5px] font-bold text-navy-950">
                Media masih digunakan
              </h2>
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="rounded p-1 text-slate-400 hover:text-navy-700"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-5">
              <p className="text-[12px] leading-relaxed text-slate-600">
                <strong className="text-navy-950">{deleting.filename}</strong> dipakai oleh{" "}
                {references?.length} konten. Menghapusnya akan membuat gambar rusak pada konten
                tersebut.
              </p>
              <ul className="mt-3 divide-y divide-navy-100 rounded-xl border border-navy-100">
                {references?.map((reference, index) => (
                  <li key={`${reference.module}-${reference.title}-${index}`} className="px-3 py-2.5">
                    <p className="text-[11.5px] font-semibold text-navy-900">{reference.title}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {reference.module} • kolom {reference.field} •{" "}
                      <a href={reference.href} className="font-semibold text-royal-700 hover:underline">
                        buka konten
                      </a>
                    </p>
                  </li>
                ))}
              </ul>
              {can.delete ? (
                <label className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-[11px] leading-relaxed text-red-800">
                  <input
                    type="checkbox"
                    checked={forceAck}
                    onChange={(event) => setForceAck(event.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-red-300 text-red-600"
                  />
                  Saya sudah mengganti gambar pada konten di atas dan tetap ingin menghapus aset ini.
                </label>
              ) : null}
            </div>
            <div className="flex justify-end gap-2 border-t border-navy-100 bg-mist/50 px-5 py-3">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="rounded-lg border border-navy-200 bg-white px-3.5 py-2 text-[11.5px] font-semibold text-navy-800 hover:bg-navy-50"
              >
                Batal
              </button>
              {can.delete ? (
                <button
                  type="button"
                  onClick={() => void confirmDelete(true)}
                  disabled={!forceAck || deleteBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {deleteBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  Hapus paksa
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {referencesBusy && deleting ? (
        <div className="fixed inset-0 z-[79] flex items-center justify-center bg-navy-950/30 backdrop-blur-[1px]">
          <div className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-[12px] font-semibold text-navy-900 shadow-xl">
            <Loader2 className="h-4 w-4 animate-spin text-royal-600" />
            Memeriksa referensi aset…
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2 rounded-xl border border-navy-100 bg-white px-3 py-2 text-[10.5px] text-slate-500">
        <Database className="h-3.5 w-3.5 text-royal-500" />
        Aset disajikan via CDN Cloudinary dengan format dan kualitas otomatis.
      </div>
    </div>
  );
}
