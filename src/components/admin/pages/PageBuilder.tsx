"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ExternalLink,
  GripVertical,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Monitor,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import { SectionRevisions } from "./SectionRevisions";
import {
  getSectionLabel,
  getSectionMeta,
  sectionTypeOptions,
  type SectionField,
} from "@/lib/admin/section-meta";
import {
  alignOptions,
  backgroundPositionOptions,
  backgroundSizeOptions,
  backgroundTypeOptions,
  badgePositionOptions,
  breakpointOptions,
  ctaPositionOptions,
  defaultSectionDesign,
  floatingPositionOptions,
  fontOptions,
  headingSizeOptions,
  imagePositionOptions,
  imageSizeOptions,
  layoutPresetOptions,
  mediaAspectOptions,
  mediaObjectFitOptions,
  mediaRadiusOptions,
  normalizeSectionDesign,
  presetSectionDesign,
  radiusOptions,
  shadowOptions,
  spacingOptions,
  toneOptions,
  widthOptions,
  type LayoutPreset,
  type ResponsiveOverrides,
  type SectionDesign,
} from "@/lib/section-design";
import type { PageDetail, SectionRow } from "@/lib/admin/page-service";

interface PageBuilderProps {
  page: PageDetail;
  initialSections: SectionRow[];
  canPublishPage: boolean;
  canRestoreRevisions: boolean;
}

function getPath(source: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => {
    if (value && typeof value === "object") return (value as Record<string, unknown>)[key];
    return undefined;
  }, source);
}

function setPath(
  source: Record<string, unknown>,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const keys = path.split(".");
  const clone: Record<string, unknown> = { ...source };
  let cursor = clone;

  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      cursor[key] = value;
      return;
    }
    const current = cursor[key];
    cursor[key] =
      current && typeof current === "object" ? { ...(current as Record<string, unknown>) } : {};
    cursor = cursor[key] as Record<string, unknown>;
  });

  return clone;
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

const statusLabels: Record<string, string> = {
  draft: "Draft",
  review: "Review",
  published: "Terbit",
  archived: "Arsip",
};

const DESIGN_BG_FIELD = "__design_background";

const previewDevices = [
  { value: "desktop", label: "Desktop", widthClass: "w-full" },
  { value: "tablet", label: "Tablet", widthClass: "w-[768px] max-w-full" },
  { value: "mobile", label: "Mobile", widthClass: "w-[390px] max-w-full" },
] as const;

type PreviewDevice = (typeof previewDevices)[number]["value"];

function numberFromInput(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function groupSectionFields(fields: SectionField[]) {
  const groups: { name: string; fields: SectionField[] }[] = [];

  for (const field of fields) {
    const name = field.group ?? "Konten";
    const existing = groups.find((group) => group.name === name);
    if (existing) existing.fields.push(field);
    else groups.push({ name, fields: [field] });
  }

  return groups;
}

const designInputClass =
  "w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[11.5px] text-navy-900 outline-none focus:border-royal-400 focus:ring-2 focus:ring-royal-100";

function DesignField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function DesignSelect<T extends string>({
  value,
  options,
  onChange,
  inheritLabel,
}: {
  value: T | "";
  options: readonly { value: T; label: string }[];
  onChange: (value: T | "") => void;
  inheritLabel?: string;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as T | "")}
      className={designInputClass}
    >
      {inheritLabel ? <option value="">{inheritLabel}</option> : null}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function DesignToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 rounded-lg border border-navy-100 bg-mist/40 px-3 py-2 text-[11px] font-medium text-navy-800">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-3.5 w-3.5 rounded border-navy-300 text-royal-600 focus:ring-royal-200"
      />
      {label}
    </label>
  );
}

export function PageBuilder({
  page,
  initialSections,
  canPublishPage,
  canRestoreRevisions,
}: PageBuilderProps) {
  const { showToast, toastView } = useToast();

  const [sections, setSections] = useState<SectionRow[]>(initialSections);
  const [pageStatus, setPageStatus] = useState(page.status);
  const [editId, setEditId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState<Record<string, unknown>>({});
  const [draftDesign, setDraftDesign] = useState<SectionDesign>(defaultSectionDesign);
  const [activeTab, setActiveTab] = useState<"content" | "design" | "revisions">("content");
  const [breakpoint, setBreakpoint] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [dragId, setDragId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [addType, setAddType] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SectionRow | null>(null);
  const [pickerField, setPickerField] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  function startEdit(section: SectionRow) {
    setEditId(section.id);
    setDraftTitle(section.title);
    setDraftContent((section.content as Record<string, unknown>) ?? {});
    setDraftDesign(normalizeSectionDesign(section.design));
    setActiveTab("content");
    setBreakpoint("desktop");
    setErrors({});
  }

  function updateDesign(patch: Partial<Omit<SectionDesign, "background" | "hideOn" | "responsive">>) {
    setDraftDesign((prev) => ({ ...prev, ...patch }));
  }

  function updateBackground(patch: Partial<SectionDesign["background"]>) {
    setDraftDesign((prev) => ({ ...prev, background: { ...prev.background, ...patch } }));
  }

  function updateHideOn(key: keyof SectionDesign["hideOn"], value: boolean) {
    setDraftDesign((prev) => ({ ...prev, hideOn: { ...prev.hideOn, [key]: value } }));
  }

  function updateResponsive(
    device: "tablet" | "mobile",
    patch: Partial<ResponsiveOverrides>,
  ) {
    setDraftDesign((prev) => ({
      ...prev,
      responsive: {
        ...prev.responsive,
        [device]: { ...prev.responsive[device], ...patch },
      },
    }));
  }

  function applyPreset(preset: LayoutPreset) {
    setDraftDesign((prev) => presetSectionDesign(preset, prev));
  }

  function resetDesign() {
    setDraftDesign(normalizeSectionDesign({}));
  }

  async function addSection() {
    if (!addType) return;
    const meta = getSectionMeta(addType);
    if (!meta) return;

    setAdding(true);
    try {
      const result = await readJson<{ section: SectionRow }>(
        await fetch(`/api/admin/pages/${page.id}/sections`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: meta.type,
            title: meta.label,
            content: meta.defaults,
          }),
        }),
      );
      setSections((prev) => [...prev, result.section]);
      setAddType("");
      showToast("success", `Seksi ${meta.label} ditambahkan sebagai draft.`);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menambah seksi.");
    } finally {
      setAdding(false);
    }
  }

  async function patchSection(
    section: SectionRow,
    body: Record<string, unknown>,
    label: string,
  ) {
    setBusyId(section.id);
    try {
      const result = await readJson<{ section: SectionRow }>(
        await fetch(`/api/admin/pages/${page.id}/sections/${section.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      setSections((prev) => prev.map((row) => (row.id === section.id ? result.section : row)));
      showToast("success", label);
      setPreviewKey((value) => value + 1);
      return result.section;
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal memperbarui seksi.");
      return null;
    } finally {
      setBusyId("");
    }
  }

  async function saveSection(nextStatus?: "draft" | "published") {
    const section = sections.find((row) => row.id === editId);
    if (!section) return;

    setSaving(true);
    setErrors({});
    try {
      const result = await readJson<{ section: SectionRow }>(
        await fetch(`/api/admin/pages/${page.id}/sections/${section.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: draftTitle,
            content: draftContent,
            design: draftDesign,
            ...(nextStatus ? { status: nextStatus } : {}),
          }),
        }),
      );
      setSections((prev) => prev.map((row) => (row.id === section.id ? result.section : row)));
      setEditId(null);
      showToast(
        "success",
        nextStatus === "published"
          ? "Seksi disimpan dan diterbitkan."
          : nextStatus === "draft"
            ? "Seksi disimpan sebagai draft."
            : "Seksi disimpan.",
      );
      setPreviewKey((value) => value + 1);
    } catch (error) {
      const details = (error as Error & { details?: { fieldErrors?: Record<string, string[]> } })
        .details;
      if (details?.fieldErrors) setErrors(details.fieldErrors);
      showToast("error", error instanceof Error ? error.message : "Gagal menyimpan seksi.");
    } finally {
      setSaving(false);
    }
  }

  async function removeSection() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await readJson(
        await fetch(`/api/admin/pages/${page.id}/sections/${deleteTarget.id}`, {
          method: "DELETE",
        }),
      );
      setSections((prev) => prev.filter((row) => row.id !== deleteTarget.id));
      if (editId === deleteTarget.id) setEditId(null);
      showToast("success", "Seksi dihapus dari halaman.");
      setPreviewKey((value) => value + 1);
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menghapus seksi.");
    } finally {
      setBusyId("");
      setDeleteTarget(null);
    }
  }

  async function persistOrder(reordered: SectionRow[]) {
    const snapshot = sections;
    setSections(reordered);
    setBusyId("reorder");

    try {
      await readJson(
        await fetch(`/api/admin/pages/${page.id}/sections/reorder`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: reordered.map((row) => row.id) }),
        }),
      );
      showToast("success", "Urutan seksi diperbarui.");
      setPreviewKey((value) => value + 1);
    } catch (error) {
      setSections(snapshot);
      showToast("error", error instanceof Error ? error.message : "Gagal mengubah urutan.");
    } finally {
      setBusyId("");
    }
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;

    const reordered = [...sections];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    await persistOrder(reordered);
  }

  async function dropOn(targetId: string) {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }

    const from = sections.findIndex((row) => row.id === dragId);
    const to = sections.findIndex((row) => row.id === targetId);
    setDragId(null);
    if (from < 0 || to < 0) return;

    const reordered = [...sections];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    await persistOrder(reordered);
  }

  async function togglePagePublish() {
    const action = pageStatus === "published" ? "unpublish" : "publish";
    setBusyId("page");
    try {
      const result = await readJson<{ status: string }>(
        await fetch(`/api/admin/content/halaman/${page.id}/workflow`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }),
      );
      setPageStatus(result.status as typeof pageStatus);
      showToast(
        "success",
        action === "publish" ? "Halaman diterbitkan." : "Halaman ditarik dari publikasi.",
      );
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal mengubah status halaman.");
    } finally {
      setBusyId("");
    }
  }

  function renderField(field: SectionField) {
    const value = getPath(draftContent, field.name);
    const error = errors[field.name]?.[0];
    const inputClass = `w-full rounded-lg border bg-white px-3 py-2 text-[12px] outline-none focus:ring-2 focus:ring-royal-100 ${
      error ? "border-red-300" : "border-navy-200 focus:border-royal-400"
    }`;

    if (field.type === "boolean") {
      const checked = value !== false;
      return (
        <span className="flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3 py-2">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) =>
              setDraftContent((prev) => setPath(prev, field.name, event.target.checked))
            }
            className="h-3.5 w-3.5 rounded border-navy-300 text-royal-600 focus:ring-royal-200"
          />
          <span className="text-[11px] font-medium text-navy-700">
            {checked ? "Ditampilkan di situs" : "Disembunyikan dari situs"}
          </span>
        </span>
      );
    }

    if (field.type === "select") {
      return (
        <select
          value={value === undefined || value === null ? "" : String(value)}
          onChange={(event) =>
            setDraftContent((prev) =>
              setPath(prev, field.name, event.target.value === "" ? undefined : event.target.value),
            )
          }
          className={inputClass}
        >
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === "number") {
      const numeric = typeof value === "number" && Number.isFinite(value) ? value : "";
      return (
        <input
          type="number"
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          value={numeric}
          onChange={(event) =>
            setDraftContent((prev) =>
              setPath(prev, field.name, numberFromInput(event.target.value)),
            )
          }
          placeholder={field.placeholder}
          className={inputClass}
        />
      );
    }

    if (field.type === "textarea") {
      return (
        <textarea
          value={String(value ?? "")}
          onChange={(event) => setDraftContent((prev) => setPath(prev, field.name, event.target.value))}
          rows={3}
          placeholder={field.placeholder}
          className={inputClass}
        />
      );
    }

    if (field.type === "list") {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return (
        <textarea
          value={list.join("\n")}
          onChange={(event) =>
            setDraftContent((prev) =>
              setPath(
                prev,
                field.name,
                event.target.value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean),
              ),
            )
          }
          rows={4}
          placeholder={field.placeholder}
          className={inputClass}
        />
      );
    }

    if (field.type === "image") {
      return (
        <div className="space-y-1.5">
          <input
            type="text"
            value={String(value ?? "")}
            onChange={(event) => setDraftContent((prev) => setPath(prev, field.name, event.target.value))}
            placeholder="/images/... atau https://res.cloudinary.com/..."
            className={inputClass}
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPickerField(field.name)}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-royal-700 hover:underline"
            >
              <ImagePlus className="h-3 w-3" />
              Pilih atau unggah gambar
            </button>
            {value ? (
              <button
                type="button"
                onClick={() =>
                  setDraftContent((prev) => {
                    let next = setPath(prev, field.name, "");
                    if (field.publicIdField) next = setPath(next, field.publicIdField, "");
                    return next;
                  })
                }
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-600 hover:underline"
              >
                <Trash2 className="h-3 w-3" />
                Hapus gambar
              </button>
            ) : null}
          </div>
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={String(value)}
              alt=""
              className="max-h-28 rounded border border-navy-100 object-cover"
            />
          ) : null}
        </div>
      );
    }

    return (
      <input
        type="text"
        value={String(value ?? "")}
        onChange={(event) => setDraftContent((prev) => setPath(prev, field.name, event.target.value))}
        placeholder={field.placeholder}
        className={inputClass}
      />
    );
  }

  return (
    <div className="space-y-5">
      {toastView}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Website builder
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            {page.title}
          </h1>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {page.route} • {sections.length} seksi • status halaman{" "}
            <span className="font-semibold text-navy-800">
              {statusLabels[pageStatus] ?? pageStatus}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={page.editHref}
            className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-mist"
          >
            <Pencil className="h-3.5 w-3.5" />
            Metadata & SEO
          </Link>
          <button
            type="button"
            onClick={() => setShowPreview((value) => !value)}
            className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-mist"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreview ? "Tutup pratinjau" : "Pratinjau"}
          </button>
          <a
            href={page.route}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-3.5 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-mist"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Buka publik
          </a>
          {canPublishPage ? (
            <button
              type="button"
              onClick={() => void togglePagePublish()}
              disabled={busyId === "page"}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-[12px] font-semibold text-white transition disabled:opacity-60 ${
                pageStatus === "published"
                  ? "bg-navy-950 hover:bg-royal-600"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {busyId === "page" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {pageStatus === "published" ? "Tarik halaman" : "Terbitkan halaman"}
            </button>
          ) : null}
        </div>
      </div>

      {showPreview ? (
        <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 px-3 py-2">
            <p className="text-[11px] font-semibold text-navy-800">
              Pratinjau halaman publik ({page.route})
            </p>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-navy-200 p-0.5">
                {previewDevices.map((device) => {
                  const Icon =
                    device.value === "desktop"
                      ? Monitor
                      : device.value === "tablet"
                        ? Tablet
                        : Smartphone;
                  return (
                    <button
                      key={device.value}
                      type="button"
                      onClick={() => setPreviewDevice(device.value)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-semibold transition ${
                        previewDevice === device.value
                          ? "bg-navy-950 text-white"
                          : "text-navy-700 hover:bg-mist"
                      }`}
                      aria-pressed={previewDevice === device.value}
                    >
                      <Icon className="h-3 w-3" />
                      {device.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setPreviewKey((value) => value + 1)}
                className="text-[10.5px] font-semibold text-royal-700 hover:underline"
              >
                Muat ulang
              </button>
            </div>
          </div>
          <div className="bg-mist p-3">
            <div
              className={`mx-auto overflow-hidden rounded-xl border border-navy-200 bg-white shadow-sm transition-all ${
                previewDevices.find((device) => device.value === previewDevice)?.widthClass ?? "w-full"
              }`}
            >
              <iframe
                key={previewKey}
                src={`/admin/preview/${page.id}`}
                title={`Pratinjau ${page.title}`}
                className="h-[560px] w-full bg-mist"
              />
            </div>
          </div>
          <p className="border-t border-navy-100 px-3 py-2 text-[10px] text-slate-500">
            Pratinjau khusus admin menampilkan draft dan seksi tersembunyi. Halaman publik hanya
            menampilkan seksi berstatus terbit dan terlihat. Gunakan tombol perangkat untuk
            memeriksa tampilan desktop, tablet, dan mobile.
          </p>
        </div>
      ) : null}

      <div className="rounded-2xl border border-navy-100 bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-[11.5px] font-semibold text-navy-900">Tambah seksi terdaftar</p>
            <p className="text-[10px] text-slate-500">
              Hanya tipe seksi terdaftar yang dapat ditambahkan. HTML/JavaScript bebas tidak
              diizinkan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={addType}
              onChange={(event) => setAddType(event.target.value)}
              className="rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-[12px] text-navy-800 outline-none focus:border-royal-400"
              aria-label="Tipe seksi"
            >
              <option value="">Pilih tipe seksi…</option>
              {sectionTypeOptions().map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void addSection()}
              disabled={!addType || adding}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-950 px-3.5 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-royal-600 disabled:opacity-60"
            >
              {adding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Tambah
            </button>
          </div>
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-navy-200 bg-white p-10 text-center">
          <p className="text-[13px] font-semibold text-navy-900">Belum ada seksi</p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            Tambahkan seksi dari daftar terdaftar untuk menyusun halaman ini.
          </p>
        </div>
      ) : (
        <ol className="space-y-2.5">
          {sections.map((section, index) => {
            const meta = getSectionMeta(section.type);
            const isEditing = editId === section.id;
            const busy = busyId === section.id;

            return (
              <li
                key={section.id}
                draggable={!isEditing && busyId !== "reorder"}
                onDragStart={() => setDragId(section.id)}
                onDragOver={(event) => {
                  if (dragId && dragId !== section.id) event.preventDefault();
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  void dropOn(section.id);
                }}
                onDragEnd={() => setDragId(null)}
                className={`overflow-hidden rounded-xl border border-navy-100 bg-white shadow-sm transition ${
                  dragId === section.id ? "opacity-50" : ""
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                  <span
                    className="cursor-grab text-slate-400 active:cursor-grabbing"
                    title="Tarik untuk mengubah urutan (atau pakai tombol panah)"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-navy-950 text-[11px] font-bold text-gold-300">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-navy-950">
                      {section.title}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {getSectionLabel(section.type)} • kunci <code>{section.key}</code>
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ${
                      section.status === "published"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {section.status === "published" ? "Terbit" : "Draft"}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      void patchSection(
                        section,
                        { visible: !section.visible },
                        section.visible ? "Seksi disembunyikan." : "Seksi ditampilkan.",
                      )
                    }
                    disabled={busy}
                    title={section.visible ? "Sembunyikan seksi" : "Tampilkan seksi"}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                      section.visible
                        ? "border-navy-200 text-navy-700 hover:bg-mist"
                        : "border-gold-200 bg-gold-50 text-gold-800"
                    }`}
                  >
                    {section.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {section.visible ? "Terlihat" : "Tersembunyi"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void patchSection(
                        section,
                        { status: section.status === "published" ? "draft" : "published" },
                        section.status === "published" ? "Seksi kembali ke draft." : "Seksi diterbitkan.",
                      )
                    }
                    disabled={busy}
                    className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {section.status === "published" ? "Jadikan draft" : "Terbitkan"}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void move(index, -1)}
                      disabled={index === 0 || busyId === "reorder"}
                      aria-label="Naikkan seksi"
                      className="rounded-md border border-navy-200 p-1.5 text-navy-700 transition hover:bg-mist disabled:opacity-40"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void move(index, 1)}
                      disabled={index === sections.length - 1 || busyId === "reorder"}
                      aria-label="Turunkan seksi"
                      className="rounded-md border border-navy-200 p-1.5 text-navy-700 transition hover:bg-mist disabled:opacity-40"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditId(null) : startEdit(section))}
                      disabled={busy}
                      className="inline-flex items-center gap-1 rounded-md border border-navy-200 px-2 py-1.5 text-[10px] font-semibold text-navy-800 transition hover:bg-mist disabled:opacity-50"
                    >
                      {isEditing ? <X className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
                      {isEditing ? "Tutup" : "Ubah"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(section)}
                      disabled={busy}
                      aria-label={`Hapus seksi ${section.title}`}
                      className="rounded-md border border-red-100 p-1.5 text-red-600 transition hover:bg-red-50 disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {isEditing && meta ? (
                  <div className="border-t border-navy-100 bg-mist/40 p-3">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex rounded-lg border border-navy-200 bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab("content")}
                          className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition ${
                            activeTab === "content"
                              ? "bg-navy-950 text-white"
                              : "text-navy-700 hover:bg-mist"
                          }`}
                        >
                          Konten
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("design")}
                          className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition ${
                            activeTab === "design"
                              ? "bg-navy-950 text-white"
                              : "text-navy-700 hover:bg-mist"
                          }`}
                        >
                          Desain &amp; Layout
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("revisions")}
                          className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition ${
                            activeTab === "revisions"
                              ? "bg-navy-950 text-white"
                              : "text-navy-700 hover:bg-mist"
                          }`}
                        >
                          Riwayat
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        {activeTab === "revisions"
                          ? "Setiap penyimpanan membuat revisi baru yang dapat dipulihkan."
                          : "Pratinjau dan halaman publik diperbarui setelah seksi disimpan."}
                      </p>
                    </div>

                    {activeTab === "revisions" ? (
                      <SectionRevisions
                        pageId={page.id}
                        sectionId={section.id}
                        canRestore={canRestoreRevisions}
                        onRestored={(restored) => {
                          setSections((prev) =>
                            prev.map((row) => (row.id === restored.id ? restored : row)),
                          );
                          setDraftTitle(restored.title);
                          setDraftContent((restored.content as Record<string, unknown>) ?? {});
                          setDraftDesign(normalizeSectionDesign(restored.design));
                          setPreviewKey((value) => value + 1);
                          showToast("success", "Revisi seksi dipulihkan.");
                        }}
                      />
                    ) : null}

                    {activeTab === "content" ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block sm:col-span-2">
                          <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                            Judul seksi (label dashboard)
                          </span>
                          <input
                            type="text"
                            value={draftTitle}
                            onChange={(event) => setDraftTitle(event.target.value)}
                            className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-[12px] outline-none focus:border-royal-400"
                          />
                          {errors.title?.[0] ? (
                            <span className="mt-1 block text-[10px] font-semibold text-red-600">
                              {errors.title[0]}
                            </span>
                          ) : null}
                        </label>

                        {groupSectionFields(meta.fields).map((group) => (
                          <div key={group.name} className="sm:col-span-2">
                            <p className="mb-2 mt-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-royal-700">
                              <span className="h-px flex-1 bg-navy-100" />
                              {group.name}
                              <span className="h-px flex-1 bg-navy-100" />
                            </p>
                            <div className="grid gap-3 sm:grid-cols-2">
                              {group.fields.map((field) => (
                                <div
                                  key={field.name}
                                  className={
                                    field.type === "textarea" ||
                                    field.type === "list" ||
                                    field.type === "image"
                                      ? "sm:col-span-2"
                                      : ""
                                  }
                                >
                                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                                    {field.label}
                                  </span>
                                  {renderField(field)}
                                  {field.help ? (
                                    <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                                      {field.help}
                                    </p>
                                  ) : null}
                                  {errors[field.name]?.[0] ? (
                                    <span className="mt-1 block text-[10px] font-semibold text-red-600">
                                      {errors[field.name][0]}
                                    </span>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : activeTab === "design" ? (
                      <div className="space-y-3">
                        <div className="flex flex-col gap-2 rounded-xl border border-navy-100 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="flex items-center gap-1.5 text-[11px] font-bold text-navy-900">
                              <LayoutTemplate className="h-3.5 w-3.5 text-royal-600" />
                              Preset tata letak
                            </p>
                            <p className="text-[10px] text-slate-500">
                              Terapkan susunan cepat, lalu sesuaikan detail di bawah.
                            </p>
                          </div>
                          <select
                            value={draftDesign.preset}
                            onChange={(event) => applyPreset(event.target.value as LayoutPreset)}
                            className="rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11.5px] text-navy-900 outline-none focus:border-royal-400"
                          >
                            {layoutPresetOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid gap-3 lg:grid-cols-2">
                          <div className="rounded-xl border border-navy-100 bg-white p-3">
                            <p className="mb-2 text-[11px] font-bold text-navy-900">
                              Latar &amp; warna
                            </p>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <DesignField label="Tipe latar">
                                <DesignSelect
                                  value={draftDesign.background.type}
                                  options={backgroundTypeOptions}
                                  onChange={(value) =>
                                    updateBackground({ type: value || "default" })
                                  }
                                />
                              </DesignField>

                              {draftDesign.background.type === "color" ? (
                                <DesignField label="Warna latar">
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="color"
                                      value={draftDesign.background.color}
                                      onChange={(event) =>
                                        updateBackground({ color: event.target.value })
                                      }
                                      className="h-8 w-10 cursor-pointer rounded border border-navy-200 bg-white p-0.5"
                                      aria-label="Warna latar"
                                    />
                                    <span className="text-[10.5px] text-slate-500">
                                      {draftDesign.background.color}
                                    </span>
                                  </div>
                                </DesignField>
                              ) : null}

                              {draftDesign.background.type === "gradient" ? (
                                <>
                                  <DesignField label="Gradasi awal">
                                    <input
                                      type="color"
                                      value={draftDesign.background.gradientFrom}
                                      onChange={(event) =>
                                        updateBackground({ gradientFrom: event.target.value })
                                      }
                                      className="h-8 w-full cursor-pointer rounded border border-navy-200 bg-white p-0.5"
                                      aria-label="Warna gradasi awal"
                                    />
                                  </DesignField>
                                  <DesignField label="Gradasi akhir">
                                    <input
                                      type="color"
                                      value={draftDesign.background.gradientTo}
                                      onChange={(event) =>
                                        updateBackground({ gradientTo: event.target.value })
                                      }
                                      className="h-8 w-full cursor-pointer rounded border border-navy-200 bg-white p-0.5"
                                      aria-label="Warna gradasi akhir"
                                    />
                                  </DesignField>
                                </>
                              ) : null}

                              {draftDesign.background.type === "image" ? (
                                <div className="space-y-1.5 sm:col-span-2">
                                  <DesignField label="Gambar latar">
                                    <input
                                      type="url"
                                      value={draftDesign.background.image}
                                      onChange={(event) =>
                                        updateBackground({ image: event.target.value })
                                      }
                                      placeholder="/images/... atau https://res.cloudinary.com/..."
                                      className={designInputClass}
                                    />
                                  </DesignField>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setPickerField(DESIGN_BG_FIELD)}
                                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-royal-700 hover:underline"
                                    >
                                      <ImagePlus className="h-3 w-3" />
                                      Pilih atau unggah gambar
                                    </button>
                                    {draftDesign.background.image ? (
                                      <button
                                        type="button"
                                        onClick={() => updateBackground({ image: "" })}
                                        className="text-[10px] font-semibold text-red-600 hover:underline"
                                      >
                                        Hapus gambar
                                      </button>
                                    ) : null}
                                  </div>
                                  <div className="grid gap-2.5 sm:grid-cols-2">
                                    <DesignField label="Fokus latar">
                                      <DesignSelect
                                        value={draftDesign.background.position}
                                        options={backgroundPositionOptions}
                                        onChange={(value) =>
                                          updateBackground({ position: value || "center" })
                                        }
                                      />
                                    </DesignField>
                                    <DesignField label="Ukuran latar">
                                      <DesignSelect
                                        value={draftDesign.background.size}
                                        options={backgroundSizeOptions}
                                        onChange={(value) =>
                                          updateBackground({ size: value || "cover" })
                                        }
                                      />
                                    </DesignField>
                                  </div>
                                </div>
                              ) : null}

                              {draftDesign.background.type === "image" ? (
                                <DesignField label={`Overlay gelap (${draftDesign.background.overlay}%)`}>
                                  <input
                                    type="range"
                                    min={0}
                                    max={90}
                                    step={5}
                                    value={draftDesign.background.overlay}
                                    onChange={(event) =>
                                      updateBackground({ overlay: Number(event.target.value) })
                                    }
                                    className="w-full accent-royal-600"
                                  />
                                </DesignField>
                              ) : null}

                              <DesignField label="Tone teks">
                                <DesignSelect
                                  value={draftDesign.tone}
                                  options={toneOptions}
                                  onChange={(value) => updateDesign({ tone: value || "default" })}
                                />
                              </DesignField>

                              <DesignField label="Warna teks kustom">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={draftDesign.textColor || "#0f172a"}
                                    onChange={(event) =>
                                      updateDesign({ textColor: event.target.value })
                                    }
                                    className="h-8 w-10 cursor-pointer rounded border border-navy-200 bg-white p-0.5"
                                    aria-label="Warna teks kustom"
                                  />
                                  {draftDesign.textColor ? (
                                    <button
                                      type="button"
                                      onClick={() => updateDesign({ textColor: "" })}
                                      className="text-[10px] font-semibold text-royal-700 hover:underline"
                                    >
                                      Ikuti tema
                                    </button>
                                  ) : (
                                    <span className="text-[10.5px] text-slate-400">
                                      Mengikuti tema
                                    </span>
                                  )}
                                </div>
                              </DesignField>
                            </div>
                          </div>

                          <div className="rounded-xl border border-navy-100 bg-white p-3">
                            <p className="mb-2 text-[11px] font-bold text-navy-900">
                              Tipografi &amp; jarak
                            </p>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <DesignField label="Jenis font">
                                <DesignSelect
                                  value={draftDesign.font}
                                  options={fontOptions}
                                  onChange={(value) => updateDesign({ font: value || "display" })}
                                />
                              </DesignField>
                              <DesignField label="Ukuran judul">
                                <DesignSelect
                                  value={draftDesign.headingSize}
                                  options={headingSizeOptions}
                                  onChange={(value) =>
                                    updateDesign({ headingSize: value || "md" })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Lebar konten">
                                <DesignSelect
                                  value={draftDesign.width}
                                  options={widthOptions}
                                  onChange={(value) => updateDesign({ width: value || "default" })}
                                />
                              </DesignField>
                              <DesignField label="Spasi vertikal">
                                <DesignSelect
                                  value={draftDesign.spacing}
                                  options={spacingOptions}
                                  onChange={(value) =>
                                    updateDesign({ spacing: value || "normal" })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Tinggi minimum (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={1600}
                                  step={20}
                                  value={draftDesign.minHeight || ""}
                                  onChange={(event) =>
                                    updateDesign({ minHeight: Number(event.target.value) || 0 })
                                  }
                                  placeholder="Otomatis"
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Perataan">
                                <DesignSelect
                                  value={draftDesign.align}
                                  options={alignOptions}
                                  onChange={(value) => updateDesign({ align: value || "left" })}
                                />
                              </DesignField>
                            </div>
                          </div>

                          <div className="rounded-xl border border-navy-100 bg-white p-3">
                            <p className="mb-2 text-[11px] font-bold text-navy-900">
                              Gambar &amp; efek
                            </p>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <DesignField label="Ukuran gambar">
                                <DesignSelect
                                  value={draftDesign.imageSize}
                                  options={imageSizeOptions}
                                  onChange={(value) =>
                                    updateDesign({ imageSize: value || "default" })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Posisi gambar">
                                <DesignSelect
                                  value={draftDesign.imagePosition}
                                  options={imagePositionOptions}
                                  onChange={(value) =>
                                    updateDesign({ imagePosition: value || "default" })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Sudut membulat">
                                <DesignSelect
                                  value={draftDesign.radius}
                                  options={radiusOptions}
                                  onChange={(value) => updateDesign({ radius: value || "none" })}
                                />
                              </DesignField>
                              <DesignField label="Bayangan">
                                <DesignSelect
                                  value={draftDesign.shadow}
                                  options={shadowOptions}
                                  onChange={(value) => updateDesign({ shadow: value || "none" })}
                                />
                              </DesignField>
                              <div className="sm:col-span-2">
                                <DesignToggle
                                  label="Tampilkan kartu mengambang (jika ada di seksi ini)"
                                  checked={draftDesign.floatingCards}
                                  onChange={(value) => updateDesign({ floatingCards: value })}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="rounded-xl border border-navy-100 bg-white p-3">
                            <p className="mb-2 text-[11px] font-bold text-navy-900">
                              Gambar: fokus &amp; bingkai
                            </p>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <DesignField label="Rasio gambar">
                                <DesignSelect
                                  value={draftDesign.mediaAspect}
                                  options={mediaAspectOptions}
                                  onChange={(value) =>
                                    updateDesign({ mediaAspect: value || "auto" })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Sudut gambar">
                                <DesignSelect
                                  value={draftDesign.mediaRadius}
                                  options={mediaRadiusOptions}
                                  onChange={(value) =>
                                    updateDesign({ mediaRadius: value || "inherit" })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Object fit">
                                <DesignSelect
                                  value={draftDesign.mediaObjectFit}
                                  options={mediaObjectFitOptions}
                                  onChange={(value) =>
                                    updateDesign({ mediaObjectFit: value === "contain" ? "contain" : "cover" })
                                  }
                                />
                              </DesignField>
                              <DesignField label={`Fokus horizontal (${draftDesign.mediaObjectX}%)`}>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={draftDesign.mediaObjectX}
                                  onChange={(event) =>
                                    updateDesign({ mediaObjectX: Number(event.target.value) })
                                  }
                                  className="w-full accent-royal-600"
                                />
                              </DesignField>
                              <DesignField label={`Fokus vertikal (${draftDesign.mediaObjectY}%)`}>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={draftDesign.mediaObjectY}
                                  onChange={(event) =>
                                    updateDesign({ mediaObjectY: Number(event.target.value) })
                                  }
                                  className="w-full accent-royal-600"
                                />
                              </DesignField>
                              <DesignField label={`Zoom gambar (${draftDesign.mediaZoom}%)`}>
                                <input
                                  type="range"
                                  min={100}
                                  max={200}
                                  step={5}
                                  value={draftDesign.mediaZoom}
                                  onChange={(event) =>
                                    updateDesign({ mediaZoom: Number(event.target.value) })
                                  }
                                  className="w-full accent-royal-600"
                                />
                              </DesignField>
                              <DesignField
                                label={`Kegelapan gambar utama (${draftDesign.imageOverlay}%)`}
                              >
                                <input
                                  type="range"
                                  min={0}
                                  max={90}
                                  step={5}
                                  value={draftDesign.imageOverlay}
                                  onChange={(event) =>
                                    updateDesign({ imageOverlay: Number(event.target.value) })
                                  }
                                  className="w-full accent-royal-600"
                                />
                              </DesignField>
                            </div>
                          </div>

                          <div className="rounded-xl border border-navy-100 bg-white p-3">
                            <p className="mb-2 text-[11px] font-bold text-navy-900">
                              Jarak &amp; layer
                            </p>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <DesignField label="Padding atas (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={240}
                                  step={4}
                                  value={draftDesign.paddingTop}
                                  onChange={(event) =>
                                    updateDesign({ paddingTop: Number(event.target.value) || 0 })
                                  }
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Padding bawah (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={240}
                                  step={4}
                                  value={draftDesign.paddingBottom}
                                  onChange={(event) =>
                                    updateDesign({ paddingBottom: Number(event.target.value) || 0 })
                                  }
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Margin atas (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={160}
                                  step={4}
                                  value={draftDesign.marginTop}
                                  onChange={(event) =>
                                    updateDesign({ marginTop: Number(event.target.value) || 0 })
                                  }
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Margin bawah (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={160}
                                  step={4}
                                  value={draftDesign.marginBottom}
                                  onChange={(event) =>
                                    updateDesign({ marginBottom: Number(event.target.value) || 0 })
                                  }
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Urutan layer (z-index)">
                                <input
                                  type="number"
                                  min={0}
                                  max={50}
                                  step={1}
                                  value={draftDesign.zIndex}
                                  onChange={(event) =>
                                    updateDesign({ zIndex: Number(event.target.value) || 0 })
                                  }
                                  className={designInputClass}
                                />
                              </DesignField>
                            </div>
                            <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                              Nilai 0 berarti mengikuti desain seksi bawaan. Padding/margin kustom
                              menimpa jarak preset dan dapat ditimpa lagi per tablet/mobile di
                              bawah.
                            </p>
                          </div>

                          <div className="rounded-xl border border-navy-100 bg-white p-3">
                            <p className="mb-2 text-[11px] font-bold text-navy-900">
                              Posisi elemen &amp; visibilitas
                            </p>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                              <DesignField label="Posisi tombol">
                                <DesignSelect
                                  value={draftDesign.ctaPosition}
                                  options={ctaPositionOptions}
                                  onChange={(value) =>
                                    updateDesign({ ctaPosition: value || "left" })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Posisi badge">
                                <DesignSelect
                                  value={draftDesign.badgePosition}
                                  options={badgePositionOptions}
                                  onChange={(value) =>
                                    updateDesign({ badgePosition: value || "inline" })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Posisi kartu mengambang">
                                <DesignSelect
                                  value={draftDesign.floatingPosition}
                                  options={floatingPositionOptions}
                                  onChange={(value) =>
                                    updateDesign({ floatingPosition: value || "auto" })
                                  }
                                />
                              </DesignField>
                              <div className="sm:col-span-2">
                                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                                  Sembunyikan seksi di
                                </p>
                                <div className="grid gap-2 sm:grid-cols-3">
                                  <DesignToggle
                                    label="Mobile"
                                    checked={draftDesign.hideOn.mobile}
                                    onChange={(value) => updateHideOn("mobile", value)}
                                  />
                                  <DesignToggle
                                    label="Tablet"
                                    checked={draftDesign.hideOn.tablet}
                                    onChange={(value) => updateHideOn("tablet", value)}
                                  />
                                  <DesignToggle
                                    label="Desktop"
                                    checked={draftDesign.hideOn.desktop}
                                    onChange={(value) => updateHideOn("desktop", value)}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl border border-navy-100 bg-white p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[11px] font-bold text-navy-900">
                              Tampilan perangkat
                            </p>
                            <div className="inline-flex rounded-lg border border-navy-200 p-0.5">
                              {breakpointOptions.map((option) => (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => setBreakpoint(option.value)}
                                  className={`rounded-md px-2.5 py-1 text-[10.5px] font-semibold transition ${
                                    breakpoint === option.value
                                      ? "bg-navy-950 text-white"
                                      : "text-navy-700 hover:bg-mist"
                                  }`}
                                >
                                  {option.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {breakpoint === "desktop" ? (
                            <p className="mt-2 rounded-lg bg-mist/60 px-3 py-2 text-[10.5px] text-slate-500">
                              Desktop memakai pengaturan dasar di atas. Pilih Tablet atau Mobile
                              untuk menimpa jarak, tinggi, perataan, dan gambar pada layar kecil.
                            </p>
                          ) : (
                            <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                              <DesignField label="Spasi vertikal">
                                <DesignSelect
                                  value={draftDesign.responsive[breakpoint].spacing ?? ""}
                                  options={spacingOptions.filter(
                                    (option) => option.value !== "normal",
                                  )}
                                  inheritLabel="Ikuti desktop"
                                  onChange={(value) =>
                                    updateResponsive(breakpoint, {
                                      spacing:
                                        value === ""
                                          ? undefined
                                          : (value as ResponsiveOverrides["spacing"]),
                                    })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Tinggi minimum (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={1600}
                                  step={20}
                                  value={draftDesign.responsive[breakpoint].minHeight ?? ""}
                                  onChange={(event) =>
                                    updateResponsive(breakpoint, {
                                      minHeight: Number(event.target.value) || undefined,
                                    })
                                  }
                                  placeholder="Ikuti desktop"
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Perataan">
                                <DesignSelect
                                  value={draftDesign.responsive[breakpoint].align ?? ""}
                                  options={alignOptions}
                                  inheritLabel="Ikuti desktop"
                                  onChange={(value) =>
                                    updateResponsive(breakpoint, {
                                      align: value === "" ? undefined : value,
                                    })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Posisi gambar">
                                <DesignSelect
                                  value={draftDesign.responsive[breakpoint].imagePosition ?? ""}
                                  options={imagePositionOptions}
                                  inheritLabel="Ikuti desktop"
                                  onChange={(value) =>
                                    updateResponsive(breakpoint, {
                                      imagePosition: value === "" ? undefined : value,
                                    })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Ukuran gambar">
                                <DesignSelect
                                  value={draftDesign.responsive[breakpoint].imageSize ?? ""}
                                  options={imageSizeOptions}
                                  inheritLabel="Ikuti desktop"
                                  onChange={(value) =>
                                    updateResponsive(breakpoint, {
                                      imageSize: value === "" ? undefined : value,
                                    })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Rasio gambar">
                                <DesignSelect
                                  value={draftDesign.responsive[breakpoint].mediaAspect ?? ""}
                                  options={mediaAspectOptions.filter(
                                    (option) => option.value !== "auto",
                                  )}
                                  inheritLabel="Ikuti desktop"
                                  onChange={(value) =>
                                    updateResponsive(breakpoint, {
                                      mediaAspect:
                                        value === ""
                                          ? undefined
                                          : (value as ResponsiveOverrides["mediaAspect"]),
                                    })
                                  }
                                />
                              </DesignField>
                              <DesignField label="Padding atas (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={240}
                                  step={4}
                                  value={draftDesign.responsive[breakpoint].paddingTop ?? ""}
                                  onChange={(event) =>
                                    updateResponsive(breakpoint, {
                                      paddingTop: numberFromInput(event.target.value),
                                    })
                                  }
                                  placeholder="Ikuti desktop"
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Padding bawah (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={240}
                                  step={4}
                                  value={draftDesign.responsive[breakpoint].paddingBottom ?? ""}
                                  onChange={(event) =>
                                    updateResponsive(breakpoint, {
                                      paddingBottom: numberFromInput(event.target.value),
                                    })
                                  }
                                  placeholder="Ikuti desktop"
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Margin atas (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={160}
                                  step={4}
                                  value={draftDesign.responsive[breakpoint].marginTop ?? ""}
                                  onChange={(event) =>
                                    updateResponsive(breakpoint, {
                                      marginTop: numberFromInput(event.target.value),
                                    })
                                  }
                                  placeholder="Ikuti desktop"
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Margin bawah (px)">
                                <input
                                  type="number"
                                  min={0}
                                  max={160}
                                  step={4}
                                  value={draftDesign.responsive[breakpoint].marginBottom ?? ""}
                                  onChange={(event) =>
                                    updateResponsive(breakpoint, {
                                      marginBottom: numberFromInput(event.target.value),
                                    })
                                  }
                                  placeholder="Ikuti desktop"
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Zoom gambar (%)">
                                <input
                                  type="number"
                                  min={100}
                                  max={200}
                                  step={5}
                                  value={draftDesign.responsive[breakpoint].mediaZoom ?? ""}
                                  onChange={(event) =>
                                    updateResponsive(breakpoint, {
                                      mediaZoom: numberFromInput(event.target.value),
                                    })
                                  }
                                  placeholder="Ikuti desktop"
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Fokus gambar X (%)">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={draftDesign.responsive[breakpoint].mediaObjectX ?? ""}
                                  onChange={(event) =>
                                    updateResponsive(breakpoint, {
                                      mediaObjectX: numberFromInput(event.target.value),
                                    })
                                  }
                                  placeholder="Ikuti desktop"
                                  className={designInputClass}
                                />
                              </DesignField>
                              <DesignField label="Fokus gambar Y (%)">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={draftDesign.responsive[breakpoint].mediaObjectY ?? ""}
                                  onChange={(event) =>
                                    updateResponsive(breakpoint, {
                                      mediaObjectY: numberFromInput(event.target.value),
                                    })
                                  }
                                  placeholder="Ikuti desktop"
                                  className={designInputClass}
                                />
                              </DesignField>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      {activeTab === "design" ? (
                        <button
                          type="button"
                          onClick={resetDesign}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-700 transition hover:bg-navy-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Reset layout
                        </button>
                      ) : (
                        <span />
                      )}
                      {activeTab === "revisions" ? null : (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditId(null)}
                            className="rounded-lg border border-navy-200 bg-white px-3.5 py-2 text-[11.5px] font-semibold text-navy-800 hover:bg-navy-50"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => void saveSection()}
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-950 px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-royal-600 disabled:opacity-60"
                          >
                            {saving ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Save className="h-3.5 w-3.5" />
                            )}
                            {section.status === "published"
                              ? "Simpan perubahan"
                              : "Simpan draft"}
                          </button>
                          {canPublishPage && section.status !== "published" ? (
                            <button
                              type="button"
                              onClick={() => void saveSection("published")}
                              disabled={saving}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              {saving ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              Simpan &amp; terbitkan
                            </button>
                          ) : null}
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus seksi ini?"
        description={
          deleteTarget
            ? `Seksi "${deleteTarget.title}" akan dihapus dari halaman ${page.title}. Tindakan ini langsung memengaruhi situs publik setelah revalidasi.`
            : ""
        }
        confirmLabel="Hapus seksi"
        busy={busyId === deleteTarget?.id}
        onConfirm={() => void removeSection()}
        onCancel={() => setDeleteTarget(null)}
      />

      <MediaPicker
        open={pickerField !== null}
        onClose={() => setPickerField(null)}
        onSelect={(url, item) => {
          if (pickerField === DESIGN_BG_FIELD) {
            updateBackground({ type: "image", image: url });
            return;
          }
          if (!pickerField) return;
          const editorSection = sections.find((row) => row.id === editId);
          const field = editorSection
            ? getSectionMeta(editorSection.type)?.fields.find((entry) => entry.name === pickerField)
            : undefined;
          setDraftContent((prev) => {
            let next = setPath(prev, pickerField, url);
            if (field?.publicIdField) {
              next = setPath(next, field.publicIdField, item?.publicId ?? "");
            }
            return next;
          });
        }}
      />
    </div>
  );
}
