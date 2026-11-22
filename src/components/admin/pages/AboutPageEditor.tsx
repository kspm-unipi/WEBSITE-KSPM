"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  ExternalLink,
  ImagePlus,
  Images,
  Loader2,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  AboutContent,
  AboutCtaContent,
  AboutDirection,
  AboutIntroIcon,
  TimelineItem,
  ValueItem,
} from "@content/types";
import type { ContentStatus } from "@/lib/validation/common";
import {
  aboutSectionLabels,
  normalizeAboutSectionOrder,
  normalizeMissionItems,
  type AboutSectionKey,
  type MissionItemDraft,
} from "@/lib/about-content";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import type { MediaItemRow } from "@/components/admin/media/MediaManager";
import { useToast } from "@/components/admin/Toast";

type Status = ContentStatus;

type ImageTarget =
  | { kind: "intro" }
  | { kind: "story" }
  | { kind: "vision" }
  | { kind: "mission"; index: number }
  | { kind: "timeline"; index: number };

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

const fallbackDirection: AboutDirection = {
  eyebrow: "Arah & Tujuan",
  title: "Bergerak dengan arah yang jelas.",
  description:
    "Arah organisasi kami dirancang agar setiap kegiatan bukan sekadar agenda, tetapi bagian dari perjalanan membangun literasi pasar modal yang berkelanjutan di lingkungan kampus.",
  goalTitle: "Tujuan organisasi",
  goalDescription:
    "Tujuan ini menjadi acuan dalam menyusun program, mengukur capaian, dan menjaga relevansi KSPM UNIPI bagi anggota.",
  goals: [],
  stepsTitle: "Langkah mencapai tujuan",
  steps: [],
};

const fallbackCta: AboutCtaContent = {
  eyebrow: "Bergabung",
  title: "Siap tumbuh bersama KSPM UNIPI?",
  highlight: "tumbuh bersama",
  description:
    "Jadilah bagian dari komunitas belajar pasar modal yang suportif. Mulai dari rasa ingin tahu, lalu tumbuh bersama melalui kelas, riset, dan kegiatan kolaboratif.",
  buttonLabel: "Daftar sekarang",
  buttonHref: "/bergabung",
};

const statusLabels: Record<Status, string> = {
  draft: "Draft",
  review: "Menunggu review",
  published: "Terbit",
  archived: "Arsip",
};

const statusClasses: Record<Status, string> = {
  draft: "bg-navy-50 text-navy-700",
  review: "bg-amber-50 text-amber-700",
  published: "bg-emerald-50 text-emerald-700",
  archived: "bg-slate-100 text-slate-600",
};

const iconOptions: { value: ValueItem["icon"]; label: string }[] = [
  { value: "integrity", label: "Integritas (perisai)" },
  { value: "innovation", label: "Inovasi (lampu)" },
  { value: "collaboration", label: "Kolaborasi (orang)" },
  { value: "professionalism", label: "Profesionalisme (tas kerja)" },
];

const introIconOptions: { value: AboutIntroIcon; label: string }[] = [
  { value: "none", label: "Tanpa ikon" },
  { value: "sparkles", label: "Bintang (sparkles)" },
  { value: "trending-up", label: "Grafik naik" },
  { value: "target", label: "Target" },
  { value: "book", label: "Buku" },
];

interface AboutPageEditorProps {
  pageId: string;
  initialContent: AboutContent;
  initialStatus: Status;
  publishedAt?: string;
  canEdit: boolean;
  canPublish: boolean;
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function sameTarget(a: ImageTarget | null, b: ImageTarget) {
  if (!a || a.kind !== b.kind) return false;
  if (a.kind === "mission" && b.kind === "mission") return a.index === b.index;
  if (a.kind === "timeline" && b.kind === "timeline") return a.index === b.index;
  return true;
}

function friendlyDate(iso?: string) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
      <div className="border-b border-navy-100 px-4 py-3">
        <h2 className="text-[13.5px] font-bold text-navy-950">{title}</h2>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500">{description}</p>
      </div>
      <div className="space-y-3 p-4">{children}</div>
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  hint,
  placeholder,
  rows,
  span,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  rows?: number;
  span?: boolean;
  type?: "text" | "url";
}) {
  const className =
    "w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400 disabled:bg-slate-50 disabled:text-slate-500";

  return (
    <label className={span ? "block sm:col-span-2" : "block"}>
      <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">{label}</span>
      {rows ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={rows}
          placeholder={placeholder}
          className={className}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={className}
        />
      )}
      {hint ? <span className="mt-1 block text-[10px] text-slate-500">{hint}</span> : null}
    </label>
  );
}

function RowShell({
  title,
  index,
  count,
  onMove,
  onRemove,
  children,
}: {
  title: string;
  index: number;
  count: number;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-navy-100 bg-navy-50/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
          {title} {index + 1}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            className="rounded p-1 text-slate-500 transition hover:bg-white disabled:opacity-30"
            aria-label="Naikkan"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === count - 1}
            className="rounded p-1 text-slate-500 transition hover:bg-white disabled:opacity-30"
            aria-label="Turunkan"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="rounded p-1 text-red-500 transition hover:bg-white"
            aria-label="Hapus"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-royal-300 px-3 py-2 text-[11px] font-semibold text-royal-700 transition hover:bg-royal-50"
    >
      <Plus className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function ImageEditor({
  image,
  publicId,
  alt,
  onAlt,
  caption,
  onCaption,
  onUpload,
  onPick,
  onRemove,
  uploading,
  aspect,
}: {
  image: string;
  publicId?: string;
  alt: string;
  onAlt: (value: string) => void;
  caption?: string;
  onCaption?: (value: string) => void;
  onUpload: () => void;
  onPick: () => void;
  onRemove: () => void;
  uploading: boolean;
  aspect: string;
}) {
  return (
    <div className="space-y-2">
      <div
        className="relative overflow-hidden rounded-xl border border-navy-100 bg-navy-50"
        style={{ aspectRatio: aspect }}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={alt || "Pratinjau gambar"}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="grid h-full place-items-center text-[11px] font-semibold text-slate-500">
            Belum ada gambar
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onUpload}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-royal-600 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-royal-700 disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          {uploading ? "Mengunggah…" : "Unggah"}
        </button>
        <button
          type="button"
          onClick={onPick}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:bg-mist disabled:opacity-60"
        >
          <Images className="h-3.5 w-3.5" />
          Media
        </button>
        {image ? (
          <button
            type="button"
            onClick={onRemove}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus
          </button>
        ) : null}
      </div>

      <p className="truncate text-[10px] text-slate-500">public_id: {publicId || "—"}</p>

      <TextField label="Alt text gambar" value={alt} onChange={onAlt} />
      {onCaption ? (
        <TextField label="Caption gambar" value={caption ?? ""} onChange={onCaption} />
      ) : null}
    </div>
  );
}

export function AboutPageEditor({
  pageId,
  initialContent,
  initialStatus,
  publishedAt,
  canEdit,
  canPublish,
}: AboutPageEditorProps) {
  const router = useRouter();
  const { showToast, toastView } = useToast();

  const [content, setContent] = useState<AboutContent>(() => ({
    ...initialContent,
    mission: normalizeMissionItems(initialContent.mission),
    sectionOrder: normalizeAboutSectionOrder(initialContent.sectionOrder),
  }));
  const [status, setStatus] = useState<Status>(initialStatus);
  const [published, setPublished] = useState(publishedAt ?? "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyWorkflow, setBusyWorkflow] = useState(false);
  const [picker, setPicker] = useState<ImageTarget | null>(null);
  const [uploadTarget, setUploadTarget] = useState<ImageTarget | null>(null);
  const [uploading, setUploading] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  function patch(patchValue: Partial<AboutContent>) {
    setContent((prev) => ({ ...prev, ...patchValue }));
    setDirty(true);
  }

  function patchIntro(patchValue: Partial<AboutContent["intro"]>) {
    setContent((prev) => ({ ...prev, intro: { ...prev.intro, ...patchValue } }));
    setDirty(true);
  }

  function patchIntroCta(patchValue: Partial<{ label: string; href: string }>) {
    setContent((prev) => ({
      ...prev,
      intro: {
        ...prev.intro,
        cta: {
          label: prev.intro.cta?.label ?? "",
          href: prev.intro.cta?.href ?? "",
          ...patchValue,
        },
      },
    }));
    setDirty(true);
  }

  function patchDirection(patchValue: Partial<AboutDirection>) {
    setContent((prev) => ({
      ...prev,
      direction: { ...(prev.direction ?? fallbackDirection), ...patchValue },
    }));
    setDirty(true);
  }

  function patchCta(patchValue: Partial<AboutCtaContent>) {
    setContent((prev) => ({
      ...prev,
      cta: { ...(prev.cta ?? fallbackCta), ...patchValue },
    }));
    setDirty(true);
  }

  function missionItems(): MissionItemDraft[] {
    return normalizeMissionItems(content.mission);
  }

  function updateMission(index: number, patchValue: Partial<MissionItemDraft>) {
    const items = missionItems().map((item, position) =>
      position === index ? { ...item, ...patchValue } : item,
    );
    patch({ mission: items });
  }

  function updateTimeline(index: number, patchValue: Partial<TimelineItem>) {
    patch({
      timeline: content.timeline.map((item, position) =>
        position === index ? { ...item, ...patchValue } : item,
      ),
    });
  }

  function updateValue(index: number, patchValue: Partial<ValueItem>) {
    patch({
      values: content.values.map((item, position) =>
        position === index ? { ...item, ...patchValue } : item,
      ),
    });
  }

  function applyImage(target: ImageTarget, url: string, publicId: string, alt: string) {
    if (target.kind === "intro") {
      patchIntro({
        image: url,
        imagePublicId: publicId || undefined,
        imageAlt: content.intro.imageAlt || alt,
      });
      return;
    }

    if (target.kind === "story") {
      patch({
        image: url,
        imagePublicId: publicId || undefined,
        imageAlt: content.imageAlt || alt,
      });
      return;
    }

    if (target.kind === "vision") {
      patch({
        visionImage: url,
        visionImagePublicId: publicId || undefined,
        visionImageAlt: content.visionImageAlt || alt,
      });
      return;
    }

    if (target.kind === "mission") {
      const item = missionItems()[target.index];
      updateMission(target.index, {
        image: url,
        imageAlt: item?.imageAlt || alt,
      });
      return;
    }

    const item = content.timeline[target.index];
    updateTimeline(target.index, {
      image: url,
      imagePublicId: publicId || undefined,
      imageAlt: item?.imageAlt || alt,
    });
  }

  function removeImage(target: ImageTarget) {
    if (target.kind === "intro") {
      patchIntro({ image: "", imagePublicId: undefined, imageCaption: "" });
    } else if (target.kind === "story") {
      patch({ image: "", imagePublicId: undefined });
    } else if (target.kind === "vision") {
      patch({ visionImage: "", visionImagePublicId: undefined, visionImageCaption: "" });
    } else if (target.kind === "mission") {
      updateMission(target.index, { image: "", imageAlt: "" });
    } else {
      updateTimeline(target.index, { image: "", imagePublicId: undefined, imageAlt: "" });
    }
  }

  function startUpload(target: ImageTarget) {
    setUploadTarget(target);
    fileInput.current?.click();
  }

  async function uploadFile(list: FileList | null) {
    const file = list?.[0];
    const target = uploadTarget;
    if (fileInput.current) fileInput.current.value = "";
    if (!file || !target) return;

    if (!ALLOWED_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) {
      showToast("error", "Gunakan JPG/PNG/WebP/GIF/AVIF maksimal 8 MB.");
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.set("folder", "tentang");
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

      applyImage(target, item.secureUrl, item.publicId, item.alt || "");
      showToast("success", "Gambar diunggah. Simpan perubahan untuk menerapkannya.");
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
      setUploadTarget(null);
    }
  }

  function validate(value: AboutContent): string | null {
    if (value.intro.title.trim().length < 3) return "Judul hero minimal 3 karakter.";
    if (!value.intro.eyebrow.trim()) return "Eyebrow hero wajib diisi.";
    if (value.intro.description.trim().length < 10) return "Deskripsi hero minimal 10 karakter.";
    const introCta = value.intro.cta;
    if (introCta && Boolean(introCta.label.trim()) !== Boolean(introCta.href.trim())) {
      return "Lengkapi teks dan tautan tombol CTA intro, atau kosongkan keduanya.";
    }
    if (introCta?.href.trim() && !introCta.href.trim().startsWith("/")) {
      return "Tautan CTA intro harus diawali tanda /.";
    }
    if (!value.eyebrow.trim()) return "Eyebrow Cerita Kami wajib diisi.";
    if (value.title.trim().length < 3) return "Judul Cerita Kami minimal 3 karakter.";
    if (
      value.paragraphs.length === 0 ||
      value.paragraphs.some((paragraph) => paragraph.trim().length < 10)
    ) {
      return "Setiap paragraf cerita minimal 10 karakter.";
    }
    if (value.vision.trim().length < 10) return "Visi minimal 10 karakter.";

    const missions = normalizeMissionItems(value.mission);
    if (missions.length === 0 || missions.some((item) => !item.text.trim())) {
      return "Isi setiap misi atau hapus baris yang kosong.";
    }

    if (
      value.values.length === 0 ||
      value.values.some((item) => !item.title.trim() || !item.description.trim())
    ) {
      return "Setiap nilai harus memiliki judul dan deskripsi.";
    }

    if (
      value.timeline.length === 0 ||
      value.timeline.some(
        (item) => !item.year.trim() || !item.title.trim() || !item.description.trim(),
      )
    ) {
      return "Setiap perjalanan harus memiliki tahun, judul, dan deskripsi.";
    }

    if (
      value.quote.text.trim().length < 10 ||
      !value.quote.name.trim() ||
      !value.quote.role.trim()
    ) {
      return "Lengkapi teks kutipan (minimal 10 karakter), nama, dan jabatan.";
    }

    const direction = value.direction;
    if (direction) {
      if (direction.goals.length === 0 || direction.goals.some((goal) => !goal.trim())) {
        return "Isi setiap tujuan organisasi atau hapus baris yang kosong.";
      }
      if (
        direction.steps.length === 0 ||
        direction.steps.some((step) => !step.title.trim() || !step.description.trim())
      ) {
        return "Setiap langkah arah organisasi harus memiliki judul dan deskripsi.";
      }
    }

    return null;
  }

  async function persist(): Promise<boolean> {
    if (!canEdit) {
      showToast("error", "Role Anda hanya dapat melihat halaman ini.");
      return false;
    }

    const problem = validate(content);
    if (problem) {
      showToast("error", problem);
      return false;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/admin/content/halaman/${pageId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });

      const result = (await response.json().catch(() => null)) as
        | {
            ok: boolean;
            error?: string;
            data?: { status?: Status; publishedAt?: string };
            details?: { fieldErrors?: Record<string, string[]> };
          }
        | null;

      if (!response.ok || !result?.ok) {
        const details = result?.details?.fieldErrors;
        const firstDetail = details ? Object.values(details).flat().filter(Boolean)[0] : "";
        showToast("error", firstDetail || result?.error || "Gagal menyimpan halaman Tentang.");
        return false;
      }

      setDirty(false);
      if (result.data?.status) setStatus(result.data.status);
      setPublished(result.data?.publishedAt ?? new Date().toISOString());
      showToast("success", "Perubahan halaman Tentang tersimpan.");
      router.refresh();
      return true;
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menyimpan halaman.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish() {
    if (!canPublish) return;

    const saved = await persist();
    if (!saved) return;

    setBusyWorkflow(true);
    try {
      const action = status === "published" ? "unpublish" : "publish";
      const response = await fetch(`/api/admin/content/halaman/${pageId}/workflow`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = (await response.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: { status?: Status } }
        | null;

      if (!response.ok || !result?.ok) {
        throw new Error(result?.error ?? "Aksi publikasi gagal.");
      }

      if (result.data?.status) setStatus(result.data.status);
      showToast(
        "success",
        action === "publish"
          ? "Halaman Tentang diterbitkan ke website publik."
          : "Halaman Tentang dikembalikan menjadi draft.",
      );
      router.refresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Aksi publikasi gagal.");
    } finally {
      setBusyWorkflow(false);
    }
  }

  function moveSection(index: number, direction: -1 | 1) {
    patch({
      sectionOrder: moveItem(normalizeAboutSectionOrder(content.sectionOrder), index, direction),
    });
  }

  const direction = content.direction ?? fallbackDirection;
  const cta = content.cta ?? fallbackCta;
  const order = normalizeAboutSectionOrder(content.sectionOrder);
  const busy = saving || uploading || busyWorkflow;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Situs · Halaman Tentang
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Kelola Halaman Tentang
          </h1>
          <p className="mt-1.5 max-w-3xl text-[12px] leading-relaxed text-slate-500">
            Ubah seluruh isi halaman /tentang tanpa menyentuh kode: hero, cerita, visi &amp; misi,
            arah &amp; tujuan, nilai, perjalanan, kutipan, gambar, dan ajakan bergabung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em] ${statusClasses[status]}`}
          >
            {statusLabels[status]}
          </span>
          <Link
            href="/admin/preview/tentang"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:bg-mist"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview draft
          </Link>
          <Link
            href="/tentang"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:bg-mist"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Lihat publik
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-navy-100 bg-white p-3 shadow-sm">
        <button
          type="button"
          onClick={() => void persist()}
          disabled={!canEdit || busy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-950 px-3.5 py-2 text-[11.5px] font-semibold text-white transition hover:bg-navy-900 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {saving ? "Menyimpan…" : "Simpan perubahan"}
        </button>

        {canPublish ? (
          <button
            type="button"
            onClick={() => void togglePublish()}
            disabled={busy}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[11.5px] font-semibold text-white transition disabled:opacity-60 ${
              status === "published"
                ? "bg-amber-600 hover:bg-amber-700"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {busyWorkflow ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {status === "published" ? "Jadikan draft" : "Simpan & terbitkan"}
          </button>
        ) : null}

        <span
          className={`text-[10.5px] font-semibold ${dirty ? "text-amber-700" : "text-emerald-700"}`}
        >
          {dirty ? "Ada perubahan belum disimpan." : "Semua perubahan tersimpan."}
        </span>
        <span className="ml-auto text-[10px] text-slate-500">
          Terakhir terbit: {friendlyDate(published)}
        </span>
      </div>

      {status !== "published" ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
          <ImagePlus className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Halaman berstatus <strong>{statusLabels[status]}</strong>. Perubahan baru tampil di
            website publik setelah Anda menekan <strong>Simpan &amp; terbitkan</strong>.
          </p>
        </div>
      ) : null}

      <fieldset disabled={!canEdit} className="m-0 min-w-0 space-y-5 border-0 p-0">
        <Card
          title="Urutan bagian halaman"
          description="Atur urutan bagian yang tampil di halaman Tentang. Hero pengantar selalu berada di paling atas."
        >
          <ol className="space-y-1.5">
            {order.map((key: AboutSectionKey, index) => (
              <li
                key={key}
                className="flex items-center gap-2 rounded-lg border border-navy-100 bg-navy-50/40 px-3 py-2"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-950 text-[10px] font-bold text-gold-300">
                  {index + 1}
                </span>
                <span className="text-[12px] font-semibold text-navy-900">
                  {aboutSectionLabels[key]}
                </span>
                <span className="ml-auto flex gap-1">
                  <button
                    type="button"
                    onClick={() => moveSection(index, -1)}
                    disabled={index === 0}
                    className="rounded p-1 text-slate-500 transition hover:bg-white disabled:opacity-30"
                    aria-label="Naikkan bagian"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(index, 1)}
                    disabled={index === order.length - 1}
                    className="rounded p-1 text-slate-500 transition hover:bg-white disabled:opacity-30"
                    aria-label="Turunkan bagian"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </span>
              </li>
            ))}
          </ol>
        </Card>

        <Card
          title="Intro / Hero Halaman"
          description="Badge, judul, subjudul, deskripsi, gambar latar, caption, ikon dekoratif, dan tombol CTA di bagian paling atas halaman Tentang."
        >
          <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
            <ImageEditor
              image={content.intro.image ?? ""}
              publicId={content.intro.imagePublicId}
              alt={content.intro.imageAlt ?? ""}
              onAlt={(value) => patchIntro({ imageAlt: value })}
              caption={content.intro.imageCaption}
              onCaption={(value) => patchIntro({ imageCaption: value })}
              onUpload={() => startUpload({ kind: "intro" })}
              onPick={() => setPicker({ kind: "intro" })}
              onRemove={() => removeImage({ kind: "intro" })}
              uploading={uploading && sameTarget(uploadTarget, { kind: "intro" })}
              aspect="16 / 9"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Badge / label di atas judul"
                value={content.intro.eyebrow}
                onChange={(value) => patchIntro({ eyebrow: value })}
              />
              <TextField
                label="Highlight judul"
                value={content.intro.highlight ?? ""}
                onChange={(value) => patchIntro({ highlight: value })}
                hint="Bagian judul yang diberi warna emas."
              />
              <TextField
                label="Judul utama intro"
                value={content.intro.title}
                onChange={(value) => patchIntro({ title: value })}
                span
              />
              <TextField
                label="Subjudul"
                value={content.intro.subtitle ?? ""}
                onChange={(value) => patchIntro({ subtitle: value })}
                hint="Opsional. Tampil di bawah judul."
                span
              />
              <TextField
                label="Deskripsi / paragraf pembuka"
                value={content.intro.description}
                onChange={(value) => patchIntro({ description: value })}
                rows={3}
                span
              />
              <label className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                  Ikon dekoratif
                </span>
                <select
                  value={content.intro.icon ?? "none"}
                  onChange={(event) =>
                    patchIntro({ icon: event.target.value as AboutIntroIcon })
                  }
                  className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400 disabled:bg-slate-50"
                >
                  {introIconOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <TextField
                label="Tombol CTA — teks"
                value={content.intro.cta?.label ?? ""}
                onChange={(value) => patchIntroCta({ label: value })}
                hint="Kosongkan teks dan tautan untuk menyembunyikan tombol."
              />
              <TextField
                label="Tombol CTA — tautan"
                value={content.intro.cta?.href ?? ""}
                onChange={(value) => patchIntroCta({ href: value })}
                placeholder="/bergabung"
              />
            </div>
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-slate-500">
            Gambar intro dipakai sebagai latar hero. Biarkan kosong untuk memakai gambar latar
            bawaan situs. Perubahan tampil di publik setelah halaman diterbitkan.
          </p>
        </Card>

        <Card
          title="Cerita Kami"
          description="Gambar utama, badge, paragraf cerita, dan tombol yang tampil di bagian awal halaman."
        >
          <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
            <ImageEditor
              image={content.image}
              publicId={content.imagePublicId}
              alt={content.imageAlt}
              onAlt={(value) => patch({ imageAlt: value })}
              caption={content.imageCaption}
              onCaption={(value) => patch({ imageCaption: value })}
              onUpload={() => startUpload({ kind: "story" })}
              onPick={() => setPicker({ kind: "story" })}
              onRemove={() => removeImage({ kind: "story" })}
              uploading={uploading && sameTarget(uploadTarget, { kind: "story" })}
              aspect="4 / 4.4"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Eyebrow"
                value={content.eyebrow}
                onChange={(value) => patch({ eyebrow: value })}
              />
              <TextField
                label="Highlight judul"
                value={content.highlight}
                onChange={(value) => patch({ highlight: value })}
              />
              <TextField
                label="Judul cerita"
                value={content.title}
                onChange={(value) => patch({ title: value })}
                span
              />
              <TextField
                label="Judul badge"
                value={content.badgeTitle ?? ""}
                onChange={(value) => patch({ badgeTitle: value })}
                hint="Contoh: Sejak 2025"
              />
              <TextField
                label="Deskripsi badge"
                value={content.badgeDescription ?? ""}
                onChange={(value) => patch({ badgeDescription: value })}
              />
              <TextField
                label="Tombol utama — label"
                value={content.storyCtaPrimary?.label ?? ""}
                onChange={(value) =>
                  patch({
                    storyCtaPrimary: {
                      label: value,
                      href: content.storyCtaPrimary?.href ?? "/pengurus",
                    },
                  })
                }
              />
              <TextField
                label="Tombol utama — tautan"
                value={content.storyCtaPrimary?.href ?? ""}
                onChange={(value) =>
                  patch({
                    storyCtaPrimary: {
                      label: content.storyCtaPrimary?.label ?? "",
                      href: value,
                    },
                  })
                }
                placeholder="/pengurus"
              />
              <TextField
                label="Tombol kedua — label"
                value={content.storyCtaSecondary?.label ?? ""}
                onChange={(value) =>
                  patch({
                    storyCtaSecondary: {
                      label: value,
                      href: content.storyCtaSecondary?.href ?? "/bergabung",
                    },
                  })
                }
              />
              <TextField
                label="Tombol kedua — tautan"
                value={content.storyCtaSecondary?.href ?? ""}
                onChange={(value) =>
                  patch({
                    storyCtaSecondary: {
                      label: content.storyCtaSecondary?.label ?? "",
                      href: value,
                    },
                  })
                }
                placeholder="/bergabung"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Paragraf cerita
            </p>
            {content.paragraphs.map((paragraph, index) => (
              <RowShell
                key={index}
                title="Paragraf"
                index={index}
                count={content.paragraphs.length}
                onMove={(step) =>
                  patch({ paragraphs: moveItem(content.paragraphs, index, step) })
                }
                onRemove={() =>
                  patch({ paragraphs: content.paragraphs.filter((_, i) => i !== index) })
                }
              >
                <textarea
                  value={paragraph}
                  onChange={(event) =>
                    patch({
                      paragraphs: content.paragraphs.map((item, position) =>
                        position === index ? event.target.value : item,
                      ),
                    })
                  }
                  rows={3}
                  className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400 disabled:bg-slate-50"
                />
              </RowShell>
            ))}
            <AddButton
              label="Tambah paragraf"
              onClick={() => patch({ paragraphs: [...content.paragraphs, ""] })}
            />
          </div>
        </Card>

        <Card
          title="Visi & Misi"
          description="Teks visi, gambar pendukung, dan daftar misi. Setiap misi dapat memiliki gambar."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Label visi"
              value={content.visionLabel ?? ""}
              onChange={(value) => patch({ visionLabel: value })}
            />
            <TextField
              label="Judul visi"
              value={content.visionTitle ?? ""}
              onChange={(value) => patch({ visionTitle: value })}
            />
            <TextField
              label="Teks visi"
              value={content.vision}
              onChange={(value) => patch({ vision: value })}
              rows={4}
              span
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
            <ImageEditor
              image={content.visionImage ?? ""}
              publicId={content.visionImagePublicId}
              alt={content.visionImageAlt ?? ""}
              onAlt={(value) => patch({ visionImageAlt: value })}
              caption={content.visionImageCaption ?? ""}
              onCaption={(value) => patch({ visionImageCaption: value })}
              onUpload={() => startUpload({ kind: "vision" })}
              onPick={() => setPicker({ kind: "vision" })}
              onRemove={() => removeImage({ kind: "vision" })}
              uploading={uploading && sameTarget(uploadTarget, { kind: "vision" })}
              aspect="16 / 10"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Label misi"
                value={content.missionLabel ?? ""}
                onChange={(value) => patch({ missionLabel: value })}
              />
              <TextField
                label="Judul misi"
                value={content.missionTitle ?? ""}
                onChange={(value) => patch({ missionTitle: value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Poin misi
            </p>
            {missionItems().map((item, index) => (
              <RowShell
                key={index}
                title="Misi"
                index={index}
                count={missionItems().length}
                onMove={(step) => patch({ mission: moveItem(missionItems(), index, step) })}
                onRemove={() => patch({ mission: missionItems().filter((_, i) => i !== index) })}
              >
                <div className="grid gap-3 lg:grid-cols-[1fr_240px]">
                  <textarea
                    value={item.text}
                    onChange={(event) => updateMission(index, { text: event.target.value })}
                    rows={3}
                    placeholder="Tulis poin misi…"
                    className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400 disabled:bg-slate-50"
                  />
                  <ImageEditor
                    image={item.image}
                    alt={item.imageAlt}
                    onAlt={(value) => updateMission(index, { imageAlt: value })}
                    onUpload={() => startUpload({ kind: "mission", index })}
                    onPick={() => setPicker({ kind: "mission", index })}
                    onRemove={() => removeImage({ kind: "mission", index })}
                    uploading={uploading && sameTarget(uploadTarget, { kind: "mission", index })}
                    aspect="4 / 3"
                  />
                </div>
              </RowShell>
            ))}
            <AddButton
              label="Tambah misi"
              onClick={() =>
                patch({ mission: [...missionItems(), { text: "", image: "", imageAlt: "" }] })
              }
            />
          </div>
        </Card>

        <Card
          title="Arah & Tujuan Organisasi"
          description="Penjelasan arah organisasi, tujuan yang ingin dicapai, dan langkah untuk mencapainya."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Eyebrow"
              value={direction.eyebrow}
              onChange={(value) => patchDirection({ eyebrow: value })}
            />
            <TextField
              label="Judul bagian"
              value={direction.title}
              onChange={(value) => patchDirection({ title: value })}
            />
            <TextField
              label="Deskripsi arah organisasi"
              value={direction.description}
              onChange={(value) => patchDirection({ description: value })}
              rows={3}
              span
            />
            <TextField
              label="Judul tujuan"
              value={direction.goalTitle}
              onChange={(value) => patchDirection({ goalTitle: value })}
            />
            <TextField
              label="Judul langkah"
              value={direction.stepsTitle}
              onChange={(value) => patchDirection({ stepsTitle: value })}
            />
            <TextField
              label="Deskripsi tujuan"
              value={direction.goalDescription}
              onChange={(value) => patchDirection({ goalDescription: value })}
              rows={3}
              span
            />
          </div>

          <div className="space-y-2">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Tujuan organisasi
            </p>
            {direction.goals.map((goal, index) => (
              <RowShell
                key={index}
                title="Tujuan"
                index={index}
                count={direction.goals.length}
                onMove={(step) =>
                  patchDirection({ goals: moveItem(direction.goals, index, step) })
                }
                onRemove={() =>
                  patchDirection({ goals: direction.goals.filter((_, i) => i !== index) })
                }
              >
                <input
                  type="text"
                  value={goal}
                  onChange={(event) =>
                    patchDirection({
                      goals: direction.goals.map((item, position) =>
                        position === index ? event.target.value : item,
                      ),
                    })
                  }
                  placeholder="Tulis tujuan organisasi…"
                  className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400 disabled:bg-slate-50"
                />
              </RowShell>
            ))}
            <AddButton
              label="Tambah tujuan"
              onClick={() => patchDirection({ goals: [...direction.goals, ""] })}
            />
          </div>

          <div className="space-y-2">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Langkah mencapai tujuan
            </p>
            {direction.steps.map((step, index) => (
              <RowShell
                key={index}
                title="Langkah"
                index={index}
                count={direction.steps.length}
                onMove={(value) =>
                  patchDirection({ steps: moveItem(direction.steps, index, value) })
                }
                onRemove={() =>
                  patchDirection({ steps: direction.steps.filter((_, i) => i !== index) })
                }
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    label="Judul langkah"
                    value={step.title}
                    onChange={(value) =>
                      patchDirection({
                        steps: direction.steps.map((item, position) =>
                          position === index ? { ...item, title: value } : item,
                        ),
                      })
                    }
                  />
                  <TextField
                    label="Deskripsi langkah"
                    value={step.description}
                    onChange={(value) =>
                      patchDirection({
                        steps: direction.steps.map((item, position) =>
                          position === index ? { ...item, description: value } : item,
                        ),
                      })
                    }
                    rows={2}
                    span
                  />
                </div>
              </RowShell>
            ))}
            <AddButton
              label="Tambah langkah"
              onClick={() =>
                patchDirection({ steps: [...direction.steps, { title: "", description: "" }] })
              }
            />
          </div>
        </Card>

        <Card
          title="Nilai Organisasi"
          description="Kartu nilai beserta ikon. Tambah, ubah, hapus, atau atur urutannya."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Eyebrow"
              value={content.valuesEyebrow ?? ""}
              onChange={(value) => patch({ valuesEyebrow: value })}
            />
            <TextField
              label="Highlight judul"
              value={content.valuesHighlight ?? ""}
              onChange={(value) => patch({ valuesHighlight: value })}
            />
            <TextField
              label="Judul bagian"
              value={content.valuesTitle ?? ""}
              onChange={(value) => patch({ valuesTitle: value })}
            />
            <TextField
              label="Deskripsi bagian"
              value={content.valuesDescription ?? ""}
              onChange={(value) => patch({ valuesDescription: value })}
            />
          </div>

          <div className="space-y-2">
            {content.values.map((value, index) => (
              <RowShell
                key={index}
                title="Nilai"
                index={index}
                count={content.values.length}
                onMove={(step) => patch({ values: moveItem(content.values, index, step) })}
                onRemove={() => patch({ values: content.values.filter((_, i) => i !== index) })}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    label="Judul nilai"
                    value={value.title}
                    onChange={(next) => updateValue(index, { title: next })}
                  />
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-navy-800">
                      Ikon
                    </span>
                    <select
                      value={value.icon}
                      onChange={(event) =>
                        updateValue(index, { icon: event.target.value as ValueItem["icon"] })
                      }
                      className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400 disabled:bg-slate-50"
                    >
                      {iconOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <TextField
                    label="Deskripsi nilai"
                    value={value.description}
                    onChange={(next) => updateValue(index, { description: next })}
                    rows={2}
                    span
                  />
                </div>
              </RowShell>
            ))}
            <AddButton
              label="Tambah nilai"
              onClick={() =>
                patch({
                  values: [...content.values, { title: "", description: "", icon: "integrity" }],
                })
              }
            />
          </div>
        </Card>

        <Card
          title="Sejarah, Perjalanan & Kutipan"
          description="Timeline perjalanan organisasi beserta foto dokumentasi, lalu kutipan penutup."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Eyebrow"
              value={content.timelineEyebrow ?? ""}
              onChange={(value) => patch({ timelineEyebrow: value })}
            />
            <TextField
              label="Judul bagian"
              value={content.timelineTitle}
              onChange={(value) => patch({ timelineTitle: value })}
            />
            <TextField
              label="Deskripsi bagian"
              value={content.timelineDescription}
              onChange={(value) => patch({ timelineDescription: value })}
              rows={2}
              span
            />
          </div>

          <div className="space-y-2">
            {content.timeline.map((item, index) => (
              <RowShell
                key={index}
                title="Perjalanan"
                index={index}
                count={content.timeline.length}
                onMove={(step) =>
                  patch({ timeline: moveItem(content.timeline, index, step) })
                }
                onRemove={() =>
                  patch({ timeline: content.timeline.filter((_, i) => i !== index) })
                }
              >
                <div className="grid gap-3 lg:grid-cols-[1fr_240px]">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                      label="Tahun / tanggal"
                      value={item.year}
                      onChange={(value) => updateTimeline(index, { year: value })}
                    />
                    <TextField
                      label="Judul"
                      value={item.title}
                      onChange={(value) => updateTimeline(index, { title: value })}
                    />
                    <TextField
                      label="Deskripsi"
                      value={item.description}
                      onChange={(value) => updateTimeline(index, { description: value })}
                      rows={3}
                      span
                    />
                  </div>
                  <ImageEditor
                    image={item.image ?? ""}
                    publicId={item.imagePublicId}
                    alt={item.imageAlt ?? ""}
                    onAlt={(value) => updateTimeline(index, { imageAlt: value })}
                    onUpload={() => startUpload({ kind: "timeline", index })}
                    onPick={() => setPicker({ kind: "timeline", index })}
                    onRemove={() => removeImage({ kind: "timeline", index })}
                    uploading={uploading && sameTarget(uploadTarget, { kind: "timeline", index })}
                    aspect="16 / 9"
                  />
                </div>
              </RowShell>
            ))}
            <AddButton
              label="Tambah perjalanan"
              onClick={() =>
                patch({
                  timeline: [
                    ...content.timeline,
                    { year: "", title: "", description: "", image: "", imageAlt: "" },
                  ],
                })
              }
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Teks kutipan"
              value={content.quote.text}
              onChange={(value) => patch({ quote: { ...content.quote, text: value } })}
              rows={3}
              span
            />
            <TextField
              label="Nama tokoh"
              value={content.quote.name}
              onChange={(value) => patch({ quote: { ...content.quote, name: value } })}
            />
            <TextField
              label="Jabatan / peran"
              value={content.quote.role}
              onChange={(value) => patch({ quote: { ...content.quote, role: value } })}
            />
          </div>
        </Card>

        <Card
          title="Ajakan Bergabung (CTA)"
          description="Judul, deskripsi, dan tombol ajakan bergabung di bagian akhir halaman Tentang."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="Eyebrow"
              value={cta.eyebrow}
              onChange={(value) => patchCta({ eyebrow: value })}
            />
            <TextField
              label="Highlight judul"
              value={cta.highlight}
              onChange={(value) => patchCta({ highlight: value })}
            />
            <TextField
              label="Judul ajakan"
              value={cta.title}
              onChange={(value) => patchCta({ title: value })}
              span
            />
            <TextField
              label="Deskripsi"
              value={cta.description}
              onChange={(value) => patchCta({ description: value })}
              rows={3}
              span
            />
            <TextField
              label="Label tombol"
              value={cta.buttonLabel}
              onChange={(value) => patchCta({ buttonLabel: value })}
            />
            <TextField
              label="Tautan tombol"
              value={cta.buttonHref}
              onChange={(value) => patchCta({ buttonHref: value })}
              placeholder="/bergabung"
            />
          </div>
        </Card>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-navy-100 bg-white p-3 shadow-sm">
          <button
            type="button"
            onClick={() => void persist()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-950 px-3.5 py-2 text-[11.5px] font-semibold text-white transition hover:bg-navy-900 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {saving ? "Menyimpan…" : "Simpan perubahan"}
          </button>
          {canPublish ? (
            <button
              type="button"
              onClick={() => void togglePublish()}
              disabled={busy}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[11.5px] font-semibold text-white transition disabled:opacity-60 ${
                status === "published"
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {busyWorkflow ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {status === "published" ? "Jadikan draft" : "Simpan & terbitkan"}
            </button>
          ) : null}
          <span
            className={`text-[10.5px] font-semibold ${dirty ? "text-amber-700" : "text-emerald-700"}`}
          >
            {dirty ? "Ada perubahan belum disimpan." : "Semua perubahan tersimpan."}
          </span>
        </div>
      </fieldset>

      <input
        ref={fileInput}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        onChange={(event) => void uploadFile(event.target.files)}
        className="hidden"
      />

      <MediaPicker
        open={picker !== null}
        onClose={() => setPicker(null)}
        onSelect={(url, item) => {
          if (picker) applyImage(picker, url, item?.publicId ?? "", item?.alt ?? "");
          setPicker(null);
        }}
      />

      {toastView}
    </div>
  );
}
