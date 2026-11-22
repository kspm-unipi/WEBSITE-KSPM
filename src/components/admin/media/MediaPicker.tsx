"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Loader2,
  Search,
  Upload,
  X,
} from "lucide-react";
import type { MediaItemRow, MediaListResult } from "./MediaManager";

interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string, item?: MediaItemRow) => void;
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/svg+xml"];

export function MediaPicker({ open, onClose, onSelect }: MediaPickerProps) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MediaListResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const uploadInput = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ]);

  useEffect(() => {
    if (!open) return;

    const id = ++requestId.current;
    setLoading(true);
    setError("");

    const params = new URLSearchParams({ page: String(page), perPage: "24" });
    if (debouncedQ) params.set("q", debouncedQ);

    fetch(`/api/admin/media?${params.toString()}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error ?? "Gagal memuat media.");
        }
        if (id === requestId.current) setData(payload.data as MediaListResult);
      })
      .catch((cause) => {
        if (id === requestId.current) {
          setError(cause instanceof Error ? cause.message : "Gagal memuat media.");
        }
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, [open, debouncedQ, page]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function choose(item: MediaItemRow) {
    onSelect(item.secureUrl, item);
    onClose();
  }

  async function uploadFromComputer(list: FileList | null) {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    const invalid = files.find(
      (file) => !ALLOWED_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES,
    );
    if (invalid) {
      setUploadError(
        `${invalid.name} ditolak. Gunakan JPG/PNG/WebP/GIF/AVIF/SVG maksimal 8 MB per berkas.`,
      );
      return;
    }

    setUploading(true);
    setUploadError("");

    try {
      const form = new FormData();
      form.set("folder", "builder");
      for (const file of files) form.append("files", file);

      const response = await fetch("/api/admin/media/upload", { method: "POST", body: form });
      const payload = (await response.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: { items?: MediaItemRow[] } }
        | null;

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error ?? "Gagal mengunggah gambar.");
      }

      const first = payload.data?.items?.[0];
      if (!first) throw new Error("Server tidak mengembalikan media hasil unggahan.");

      onSelect(first.secureUrl, first);
      onClose();
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
      if (uploadInput.current) uploadInput.current.value = "";
    }
  }

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-picker-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
          <div>
            <h2 id="media-picker-title" className="text-[13.5px] font-bold text-navy-950">
              Pilih gambar dari pustaka media
            </h2>
            <p className="mt-0.5 text-[10.5px] text-slate-500">
              Gambar dipilih berdasarkan URL Cloudinary yang sudah dioptimalkan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 transition hover:text-navy-700"
            aria-label="Tutup pemilih media"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-navy-100 px-5 py-3">
          <label className="relative block">
            <span className="sr-only">Cari media</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Cari nama berkas, alt, atau public ID…"
              className="w-full rounded-lg border border-navy-200 py-2 pl-9 pr-3 text-[12px] outline-none focus:border-royal-400"
            />
          </label>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => uploadInput.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-royal-600 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-royal-700 disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploading ? "Mengunggah…" : "Unggah dari komputer"}
            </button>
            <input
              ref={uploadInput}
              type="file"
              accept={ALLOWED_TYPES.join(",")}
              multiple
              onChange={(event) => void uploadFromComputer(event.target.files)}
              className="hidden"
            />
            <span className="text-[10px] text-slate-500">
              JPG, PNG, WebP, GIF, AVIF, SVG · maks. 8 MB. SVG dikonversi ke PNG dan diunggah ke
              Cloudinary.
            </span>
          </div>

          {uploadError ? (
            <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
              {uploadError}
            </p>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-[12px] font-semibold text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-royal-600" />
              Memuat pustaka media…
            </div>
          ) : error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-700">
              {error}
            </p>
          ) : !data || data.items.length === 0 ? (
            <div className="py-14 text-center">
              <ImageIcon className="mx-auto h-8 w-8 text-navy-300" />
              <p className="mt-3 text-[12.5px] font-semibold text-navy-900">Tidak ada media</p>
              <p className="mt-1 text-[11px] text-slate-500">
                Unggah gambar dari komputer lewat tombol di atas, atau kelola pustaka di halaman
                Media.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {data.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => choose(item)}
                  className="group overflow-hidden rounded-lg border border-navy-100 text-left transition hover:border-royal-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-royal-300"
                  title={`Pilih ${item.filename}`}
                >
                  <span className="relative block aspect-[4/3] bg-navy-50">
                    <Image
                      src={item.secureUrl}
                      alt={item.alt || item.originalName}
                      fill
                      sizes="200px"
                      className="object-cover"
                    />
                  </span>
                  <span className="block truncate px-2 py-1.5 text-[10px] font-semibold text-navy-900">
                    {item.filename}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy-100 bg-mist/50 px-5 py-3">
          <Link
            href="/admin/media"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-semibold text-royal-700 hover:underline"
          >
            Buka manajemen media
          </Link>
          {data && data.pageCount > 1 ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={data.page <= 1 || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-50"
              >
                <ChevronLeft className="h-3 w-3" />
                Sebelumnya
              </button>
              <span className="text-[10px] text-slate-500">
                {data.page}/{data.pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(data.pageCount, value + 1))}
                disabled={data.page >= data.pageCount || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-200 bg-white px-2 py-1.5 text-[10.5px] font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-50"
              >
                Berikutnya
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
