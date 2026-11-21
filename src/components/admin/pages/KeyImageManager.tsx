"use client";

import { useRef, useState } from "react";
import {
  Eye,
  ImagePlus,
  Images,
  Loader2,
  RotateCcw,
  Save,
  Send,
  Upload,
} from "lucide-react";
import type { KeyImageState, KeyImagesState } from "@/lib/admin/key-images";
import {
  imageSizeOptions,
  mediaAspectOptions,
  mediaObjectFitOptions,
  type SectionImageSize,
  type SectionMediaAspect,
  type SectionMediaObjectFit,
} from "@/lib/section-design";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import { useToast } from "@/components/admin/Toast";
import type { MediaItemRow } from "@/components/admin/media/MediaManager";

type Kind = "hero" | "about";

interface ImageDraft {
  image: string;
  publicId: string;
  alt: string;
  caption: string;
  objectX: number;
  objectY: number;
  zoom: number;
  aspect: SectionMediaAspect;
  objectFit: SectionMediaObjectFit;
  size: SectionImageSize;
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

const aspectRatio: Record<SectionMediaAspect, string> = {
  auto: "4 / 3",
  square: "1 / 1",
  landscape: "4 / 3",
  portrait: "4 / 5",
  wide: "16 / 9",
  tall: "3 / 4",
};

function draftFrom(state: KeyImageState): ImageDraft {
  return {
    image: state.image,
    publicId: state.publicId,
    alt: state.alt,
    caption: state.caption,
    objectX: state.objectX,
    objectY: state.objectY,
    zoom: state.zoom,
    aspect: state.aspect,
    objectFit: state.objectFit,
    size: state.size,
  };
}

function statusLabel(state: KeyImageState): string {
  if (state.sectionStatus === "published") return "Terbit";
  if (state.sectionStatus === "missing") return "Seksi belum ada";
  return "Draft";
}

interface KeyImageManagerProps {
  initial: KeyImagesState;
  canPublish: boolean;
}

export function KeyImageManager({ initial, canPublish }: KeyImageManagerProps) {
  const { showToast, toastView } = useToast();
  const [saved, setSaved] = useState(initial);
  const [hero, setHero] = useState<ImageDraft>(() => draftFrom(initial.hero));
  const [about, setAbout] = useState<ImageDraft>(() => draftFrom(initial.about));
  const [picker, setPicker] = useState<Kind | null>(null);
  const [uploading, setUploading] = useState<Kind | "">("");
  const [saving, setSaving] = useState<Kind | "">("");

  const heroUpload = useRef<HTMLInputElement>(null);
  const aboutUpload = useRef<HTMLInputElement>(null);

  const setDraft = (kind: Kind, patch: Partial<ImageDraft>) => {
    if (kind === "hero") setHero((prev) => ({ ...prev, ...patch }));
    else setAbout((prev) => ({ ...prev, ...patch }));
  };

  const draftFor = (kind: Kind) => (kind === "hero" ? hero : about);

  function reset(kind: Kind) {
    setDraft(kind, draftFrom(kind === "hero" ? saved.hero : saved.about));
  }

  async function uploadFromComputer(kind: Kind, list: FileList | null) {
    const file = list?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) {
      showToast("error", "Gunakan JPG/PNG/WebP/GIF/AVIF maksimal 8 MB.");
      return;
    }

    setUploading(kind);
    try {
      const form = new FormData();
      form.set("folder", "key-images");
      form.append("files", file);

      const response = await fetch("/api/admin/media/upload", { method: "POST", body: form });
      const payload = (await response.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: { items?: MediaItemRow[] } }
        | null;

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error ?? "Gagal mengunggah gambar.");
      }

      const item = payload.data?.items?.[0];
      if (!item) throw new Error("Server tidak mengembalikan media hasil unggahan.");

      setDraft(kind, {
        image: item.secureUrl,
        publicId: item.publicId,
        alt: draftFor(kind).alt || item.alt || "",
      });
      showToast("success", "Gambar diunggah. Klik Simpan & terbitkan untuk menampilkan di situs publik.");
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading("");
      if (kind === "hero" && heroUpload.current) heroUpload.current.value = "";
      if (kind === "about" && aboutUpload.current) aboutUpload.current.value = "";
    }
  }

  async function save(kind: Kind, publish: boolean) {
    const draft = draftFor(kind);
    if (!draft.image.trim()) {
      showToast("error", "Pilih gambar terlebih dahulu.");
      return;
    }

    setSaving(kind);
    try {
      const payload = {
        image: draft.image.trim(),
        publicId: draft.publicId,
        alt: draft.alt,
        objectX: draft.objectX,
        objectY: draft.objectY,
        zoom: draft.zoom,
        aspect: draft.aspect,
        objectFit: draft.objectFit,
        size: draft.size,
        publish,
        ...(kind === "about" ? { caption: draft.caption } : {}),
      };

      const response = await fetch("/api/admin/key-images", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ [kind]: payload }),
      });
      const result = (await response.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: KeyImagesState }
        | null;

      if (!response.ok || !result?.ok || !result.data) {
        throw new Error(result?.error ?? "Gagal menyimpan gambar.");
      }

      setSaved(result.data);
      setHero(draftFrom(result.data.hero));
      setAbout(draftFrom(result.data.about));
      showToast(
        "success",
        publish
          ? "Gambar disimpan dan diterbitkan ke website publik."
          : "Gambar disimpan tanpa mengubah status publikasi.",
      );
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menyimpan gambar.");
    } finally {
      setSaving("");
    }
  }

  function card(kind: Kind) {
    const draft = draftFor(kind);
    const state = kind === "hero" ? saved.hero : saved.about;
    const busy = saving === kind || uploading === kind;
    const inputRef = kind === "hero" ? heroUpload : aboutUpload;

    return (
      <section className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 px-4 py-3">
          <div>
            <h2 className="text-[13.5px] font-bold text-navy-950">
              {kind === "hero" ? "Gambar Hero Homepage" : "Gambar Section Tentang"}
            </h2>
            <p className="mt-0.5 text-[10.5px] text-slate-500">
              {kind === "hero"
                ? "Gambar di sebelah kanan judul “Wadah Edukasi Pasar Modal untuk Mahasiswa UNIPI”."
                : "Gambar di sebelah kiri deskripsi “Lebih dari sekadar komunitas investasi”."}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em] ${
              state.sectionStatus === "published"
                ? "bg-emerald-50 text-emerald-700"
                : state.sectionStatus === "missing"
                  ? "bg-amber-50 text-amber-700"
                  : "bg-navy-50 text-navy-700"
            }`}
          >
            {statusLabel(state)}
          </span>
        </div>

        <div className="grid gap-4 p-4 lg:grid-cols-[320px_1fr]">
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
              Pratinjau langsung
            </p>
            <div
              className="relative overflow-hidden rounded-[1.75rem] border border-navy-100 bg-navy-100"
              style={{ aspectRatio: aspectRatio[draft.aspect] }}
            >
              {draft.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={draft.image}
                  alt={draft.alt || "Pratinjau gambar"}
                  className="h-full w-full"
                  style={{
                    objectFit: draft.objectFit,
                    objectPosition: `${draft.objectX}% ${draft.objectY}%`,
                    transform: `scale(${draft.zoom / 100})`,
                  }}
                />
              ) : (
                <div className="grid h-full place-items-center text-[11px] font-semibold text-slate-500">
                  Belum ada gambar
                </div>
              )}
              {kind === "about" && draft.caption ? (
                <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[9.5px] font-semibold text-navy-900 backdrop-blur">
                  {draft.caption}
                </span>
              ) : null}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-royal-600 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-royal-700 disabled:opacity-60"
              >
                {uploading === kind ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploading === kind ? "Mengunggah…" : "Unggah dari komputer"}
              </button>
              <input
                ref={inputRef}
                type="file"
                accept={ALLOWED_TYPES.join(",")}
                onChange={(event) => void uploadFromComputer(kind, event.target.files)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setPicker(kind)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:bg-mist disabled:opacity-60"
              >
                <Images className="h-3.5 w-3.5" />
                Media Library
              </button>
            </div>

            <a
              href={kind === "hero" ? "/" : "/tentang"}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-semibold text-royal-700 hover:underline"
            >
              <Eye className="h-3 w-3" />
              Lihat halaman publik
            </a>
          </div>

          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                URL gambar (secure_url)
              </span>
              <input
                type="url"
                value={draft.image}
                onChange={(event) => setDraft(kind, { image: event.target.value, publicId: "" })}
                placeholder="https://res.cloudinary.com/..."
                className="w-full rounded-lg border border-navy-200 px-2.5 py-2 text-[11.5px] outline-none focus:border-royal-400"
              />
              <span className="mt-1 block truncate text-[10px] text-slate-500">
                public_id: {draft.publicId || "—"}
              </span>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                  Alt text
                </span>
                <input
                  type="text"
                  value={draft.alt}
                  onChange={(event) => setDraft(kind, { alt: event.target.value })}
                  className="w-full rounded-lg border border-navy-200 px-2.5 py-2 text-[11.5px] outline-none focus:border-royal-400"
                />
              </label>

              {kind === "about" ? (
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                    Caption gambar
                  </span>
                  <input
                    type="text"
                    value={draft.caption}
                    onChange={(event) => setDraft(kind, { caption: event.target.value })}
                    className="w-full rounded-lg border border-navy-200 px-2.5 py-2 text-[11.5px] outline-none focus:border-royal-400"
                  />
                </label>
              ) : null}

              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                  Aspect ratio
                </span>
                <select
                  value={draft.aspect}
                  onChange={(event) =>
                    setDraft(kind, { aspect: event.target.value as SectionMediaAspect })
                  }
                  className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[11.5px] outline-none focus:border-royal-400"
                >
                  {mediaAspectOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                  Ukuran gambar
                </span>
                <select
                  value={draft.size}
                  onChange={(event) =>
                    setDraft(kind, { size: event.target.value as SectionImageSize })
                  }
                  className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[11.5px] outline-none focus:border-royal-400"
                >
                  {imageSizeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                  Object fit
                </span>
                <select
                  value={draft.objectFit}
                  onChange={(event) =>
                    setDraft(kind, { objectFit: event.target.value as SectionMediaObjectFit })
                  }
                  className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[11.5px] outline-none focus:border-royal-400"
                >
                  {mediaObjectFitOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                  Posisi X ({draft.objectX}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.objectX}
                  onChange={(event) =>
                    setDraft(kind, { objectX: Number(event.target.value) })
                  }
                  className="w-full accent-royal-600"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                  Posisi Y ({draft.objectY}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.objectY}
                  onChange={(event) =>
                    setDraft(kind, { objectY: Number(event.target.value) })
                  }
                  className="w-full accent-royal-600"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                  Zoom ({draft.zoom}%)
                </span>
                <input
                  type="range"
                  min={100}
                  max={200}
                  step={5}
                  value={draft.zoom}
                  onChange={(event) => setDraft(kind, { zoom: Number(event.target.value) })}
                  className="w-full accent-royal-600"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-navy-100 pt-3">
              <button
                type="button"
                onClick={() => void save(kind, false)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:bg-mist disabled:opacity-60"
              >
                {saving === kind ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Simpan
              </button>
              {canPublish ? (
                <button
                  type="button"
                  onClick={() => void save(kind, true)}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving === kind ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Simpan &amp; terbitkan
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => reset(kind)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold text-slate-600 transition hover:bg-mist disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Kembalikan
              </button>
              <span className="ml-auto text-[10px] text-slate-500">
                Terakhir diubah: {state.updatedAt ? new Date(state.updatedAt).toLocaleString("id-ID") : "—"}
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
          Situs · Gambar Utama
        </p>
        <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
          Kelola Gambar Hero &amp; Section Tentang
        </h1>
        <p className="mt-1.5 max-w-3xl text-[12px] leading-relaxed text-slate-500">
          Unggah ke Cloudinary atau pilih dari Media Library, atur fokus, zoom, rasio, dan
          object-fit, lalu simpan. Tekan “Simpan &amp; terbitkan” agar perubahan langsung tampil
          di website publik.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-royal-100 bg-royal-50/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-royal-900">
        <ImagePlus className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          URL gambar (<code className="rounded bg-white/70 px-1">secure_url</code>) dan{" "}
          <code className="rounded bg-white/70 px-1">public_id</code> Cloudinary disimpan ke
          MongoDB Atlas. Gambar diambil langsung oleh komponen publik — tidak ada URL
          ter-hardcode.
        </p>
      </div>

      {card("hero")}
      {card("about")}

      <MediaPicker
        open={picker !== null}
        onClose={() => setPicker(null)}
        onSelect={(url, item) => {
          if (!picker) return;
          const current = draftFor(picker);
          setDraft(picker, {
            image: url,
            publicId: item?.publicId ?? "",
            alt: current.alt || item?.alt || "",
          });
          setPicker(null);
        }}
      />

      {toastView}
    </div>
  );
}
