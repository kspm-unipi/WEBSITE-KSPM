"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  CornerDownRight,
  Eye,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { getModuleMeta, type FieldDef, type RepeaterFieldDef } from "@/lib/admin/content-meta";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";
import { MediaPicker } from "@/components/admin/media/MediaPicker";
import { StatusBadge } from "./StatusBadge";
import { RevisionsPanel } from "./RevisionsPanel";

type Status = "draft" | "review" | "published" | "archived";

interface ContentEditorProps {
  moduleKey: string;
  recordId?: string;
  initialValues?: Record<string, unknown> | null;
  status?: Status;
  publishedAt?: string;
  publicHref?: string | null;
  readOnly?: boolean;
  fieldOptions?: Record<string, { value: string; label: string }[]>;
  can: { update: boolean; publish: boolean; delete: boolean; restore: boolean };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 160);
}

function getPath(source: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => {
    if (value && typeof value === "object") return (value as Record<string, unknown>)[key];
    return undefined;
  }, source);
}

function setPath(source: Record<string, unknown>, path: string, value: unknown): Record<string, unknown> {
  const keys = path.split(".");
  const clone: Record<string, unknown> = { ...source };
  let cursor = clone;

  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      cursor[key] = value;
      return;
    }

    const current = cursor[key];
    cursor[key] = current && typeof current === "object" ? { ...(current as Record<string, unknown>) } : {};
    cursor = cursor[key] as Record<string, unknown>;
  });

  return clone;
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

function initialFromMeta(metaDefaults: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(metaDefaults)) as Record<string, unknown>;
}

function fieldLabel(field: RepeaterFieldDef) {
  return field.label;
}

export function ContentEditor({
  moduleKey,
  recordId,
  initialValues,
  status: initialStatus = "draft",
  publishedAt,
  publicHref,
  readOnly = false,
  fieldOptions,
  can,
}: ContentEditorProps) {
  const meta = getModuleMeta(moduleKey);
  const router = useRouter();
  const { showToast, toastView } = useToast();

  const [values, setValues] = useState<Record<string, unknown>>(
    () => initialValues ?? (meta ? initialFromMeta(meta.createDefaults) : {}),
  );
  const [status, setStatus] = useState<Status>(initialStatus);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(recordId));
  const [showPreview, setShowPreview] = useState(false);
  const [jsonErrors, setJsonErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmWorkflow, setConfirmWorkflow] = useState<string | null>(null);
  const [busyWorkflow, setBusyWorkflow] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<
    { kind: "field"; name: string } | { kind: "repeater"; index: number; name: string } | null
  >(null);
  const [taxonomy, setTaxonomy] = useState<{ categories: string[]; tags: string[] }>({
    categories: [],
    tags: [],
  });
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    if (moduleKey !== "artikel") return;

    let active = true;
    fetch("/api/admin/taxonomy")
      .then((response) => response.json())
      .then((result: { ok?: boolean; data?: { categories?: string[]; tags?: string[] } }) => {
        if (!active || !result.ok || !result.data) return;
        setTaxonomy({
          categories: result.data.categories ?? [],
          tags: result.data.tags ?? [],
        });
      })
      .catch(() => {
        // saran taksonomi bersifat opsional
      });

    return () => {
      active = false;
    };
  }, [moduleKey]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const update = useCallback((path: string, value: unknown) => {
    setValues((prev) => setPath(prev, path, value));
    setDirty(true);
  }, []);

  if (!meta) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-700">
        Modul konten tidak dikenal.
      </p>
    );
  }

  function handleTextChange(field: FieldDef, value: string) {
    update(field.name, value);

    if (field.name === meta?.slugField) {
      setSlugTouched(true);
      return;
    }

    if (field.type === "text" && field.slugFrom && !slugTouched && meta?.slugField) {
      if (field.name === field.slugFrom) {
        update(meta.slugField, slugify(value));
      }
    }
  }

  function buildPayload(): Record<string, unknown> | null {
    if (!meta) return null;

    const payload: Record<string, unknown> = {};
    const invalidJson: Record<string, string> = {};

    for (const field of meta.fields) {
      if (field.type === "json") {
        const raw = getPath(values, field.name);
        if (typeof raw === "string") {
          try {
            payload[field.name] = JSON.parse(raw || "{}");
          } catch {
            invalidJson[field.name] = "JSON tidak valid. Periksa format kurung dan koma.";
          }
        } else {
          payload[field.name] = raw ?? {};
        }
        continue;
      }

      if (field.type === "nav") {
        const rows = (getPath(values, field.name) as Record<string, unknown>[] | undefined) ?? [];
        payload[field.name] = rows.map((row) => {
          const children =
            (row.children as Record<string, unknown>[] | undefined) ?? [];
          return {
            label: String(row.label ?? "").trim(),
            href: String(row.href ?? "").trim(),
            visible: row.visible !== false,
            children: children
              .map((child) => ({
                label: String(child.label ?? "").trim(),
                href: String(child.href ?? "").trim(),
                visible: child.visible !== false,
              }))
              .filter((child) => child.label || child.href),
          };
        });
        continue;
      }

      if (field.type === "repeater") {
        const rows = (getPath(values, field.name) as Record<string, unknown>[] | undefined) ?? [];
        payload[field.name] = rows.map((row) => {
          const item: Record<string, unknown> = {};
          for (const child of field.repeater?.fields ?? []) {
            item[child.name] = row[child.name] ?? (child.type === "number" ? 0 : child.type === "boolean" ? false : "");
          }
          return item;
        });
        continue;
      }

      const value = getPath(values, field.name);
      payload[field.name] = value ?? (field.type === "boolean" ? false : "");

      if (field.type === "number" && typeof payload[field.name] === "string") {
        const parsed = Number(payload[field.name]);
        payload[field.name] = Number.isFinite(parsed) ? parsed : 0;
      }
    }

    if (Object.keys(invalidJson).length > 0) {
      setJsonErrors(invalidJson);
      return null;
    }

    setJsonErrors({});
    return payload;
  }

  async function save() {
    const payload = buildPayload();
    if (!payload) {
      showToast("error", "Periksa kembali isian JSON yang tidak valid.");
      return;
    }

    setSaving(true);
    setErrors({});

    try {
      const endpoint = recordId
        ? `/api/admin/content/${moduleKey}/${recordId}`
        : `/api/admin/content/${moduleKey}`;
      const response = await fetch(endpoint, {
        method: recordId ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as {
        ok: boolean;
        error?: string;
        data?: { id?: string };
        details?: { fieldErrors?: Record<string, string[]> };
      };

      if (!response.ok || !result.ok) {
        if (result.details?.fieldErrors) {
          setErrors(result.details.fieldErrors);
          showToast("error", "Beberapa isian belum valid. Periksa tanda merah pada form.");
        } else {
          showToast("error", result.error ?? "Gagal menyimpan konten.");
        }
        return;
      }

      setDirty(false);
      showToast("success", recordId ? "Perubahan tersimpan." : "Konten baru dibuat sebagai draft.");

      if (!recordId && result.data?.id) {
        router.replace(`/admin/${moduleKey}/${result.data.id}`);
        router.refresh();
      } else {
        router.refresh();
      }
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menyimpan konten.");
    } finally {
      setSaving(false);
    }
  }

  async function runWorkflow(action: string) {
    if (!recordId) return;
    setBusyWorkflow(true);

    try {
      const response = await fetch(`/api/admin/content/${moduleKey}/${recordId}/workflow`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = (await response.json()) as { ok: boolean; error?: string; data?: { status?: Status } };

      if (!response.ok || !result.ok) throw new Error(result.error ?? "Aksi gagal.");

      if (result.data?.status) setStatus(result.data.status);
      showToast("success", "Status workflow diperbarui.");
      router.refresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Aksi gagal.");
    } finally {
      setBusyWorkflow(false);
      setConfirmWorkflow(null);
    }
  }

  async function removeRecord() {
    if (!recordId) return;

    try {
      const response = await fetch(`/api/admin/content/${moduleKey}/${recordId}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as { ok: boolean; error?: string };

      if (!response.ok || !result.ok) throw new Error(result.error ?? "Gagal menghapus.");

      showToast("success", "Konten berhasil dihapus.");
      router.push(`/admin/${moduleKey}`);
      router.refresh();
    } catch (error) {
      showToast("error", error instanceof Error ? error.message : "Gagal menghapus.");
      setConfirmDelete(false);
    }
  }

  function fieldError(name: string) {
    return errors[name]?.[0];
  }

  function renderRepeater(field: FieldDef) {
    const rows = (getPath(values, field.name) as Record<string, unknown>[] | undefined) ?? [];
    const childFields = field.repeater?.fields ?? [];

    function updateRow(index: number, child: string, value: unknown) {
      const next = rows.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [child]: value } : row,
      );
      update(field.name, next);
    }

    function move(index: number, direction: -1 | 1) {
      const target = index + direction;
      if (target < 0 || target >= rows.length) return;
      const next = [...rows];
      [next[index], next[target]] = [next[target], next[index]];
      update(field.name, next);
    }

    return (
      <div className="space-y-2.5">
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-navy-200 px-3 py-4 text-center text-[11px] text-slate-500">
            {field.repeater?.emptyText ?? "Belum ada item."}
          </p>
        ) : null}

        {rows.map((row, index) => (
          <div key={index} className="rounded-lg border border-navy-100 bg-navy-50/40 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                Item {index + 1}
              </span>
              {!readOnly ? (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    className="rounded p-1 text-slate-500 transition hover:bg-white disabled:opacity-30"
                    aria-label="Naikkan"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === rows.length - 1}
                    className="rounded p-1 text-slate-500 transition hover:bg-white disabled:opacity-30"
                    aria-label="Turunkan"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => update(field.name, rows.filter((_, rowIndex) => rowIndex !== index))}
                    className="rounded p-1 text-red-500 transition hover:bg-white"
                    aria-label="Hapus item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {childFields.map((child) => (
                <div key={child.name} className={child.type === "textarea" ? "sm:col-span-2" : ""}>
                  <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                    {fieldLabel(child)}
                  </label>
                  {child.type === "boolean" ? (
                    <label className="flex items-center gap-2 text-[11.5px] text-navy-800">
                      <input
                        type="checkbox"
                        checked={Boolean(row[child.name])}
                        onChange={(event) => updateRow(index, child.name, event.target.checked)}
                        disabled={readOnly}
                        className="h-4 w-4 rounded border-navy-300 text-royal-600"
                      />
                      Tampilkan
                    </label>
                  ) : child.type === "textarea" ? (
                    <textarea
                      value={String(row[child.name] ?? "")}
                      onChange={(event) => updateRow(index, child.name, event.target.value)}
                      disabled={readOnly}
                      rows={2}
                      className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400"
                    />
                  ) : child.type === "image" ? (
                    <div className="space-y-1.5">
                      <input
                        type="url"
                        value={String(row[child.name] ?? "")}
                        onChange={(event) => updateRow(index, child.name, event.target.value)}
                        disabled={readOnly}
                        placeholder="/images/... atau https://res.cloudinary.com/..."
                        className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400"
                      />
                      {!readOnly ? (
                        <button
                          type="button"
                          onClick={() => setPickerTarget({ kind: "repeater", index, name: child.name })}
                          className="text-[10px] font-semibold text-royal-700 hover:underline"
                        >
                          Pilih dari pustaka media
                        </button>
                      ) : null}
                      {row[child.name] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={String(row[child.name])}
                          alt=""
                          className="h-14 w-24 rounded border border-navy-100 object-cover"
                        />
                      ) : null}
                    </div>
                  ) : (
                    <input
                      type={child.type === "number" ? "number" : "text"}
                      value={String(row[child.name] ?? "")}
                      onChange={(event) => updateRow(index, child.name, event.target.value)}
                      disabled={readOnly}
                      placeholder={child.placeholder}
                      className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {!readOnly ? (
          <button
            type="button"
            onClick={() => {
              const empty: Record<string, unknown> = {};
              for (const child of childFields) {
                empty[child.name] = child.type === "boolean" ? true : "";
              }
              update(field.name, [...rows, empty]);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-royal-300 px-3 py-2 text-[11px] font-semibold text-royal-700 transition hover:bg-royal-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {field.repeater?.addLabel ?? "Tambah item"}
          </button>
        ) : null}
      </div>
    );
  }

  function renderNav(field: FieldDef) {
    const rows = (getPath(values, field.name) as Record<string, unknown>[] | undefined) ?? [];

    function setRows(next: Record<string, unknown>[]) {
      update(field.name, next);
    }

    function updateRow(index: number, patch: Record<string, unknown>) {
      setRows(rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
    }

    function moveRow(index: number, direction: -1 | 1) {
      const target = index + direction;
      if (target < 0 || target >= rows.length) return;
      const next = [...rows];
      [next[index], next[target]] = [next[target], next[index]];
      setRows(next);
    }

    function removeRow(index: number) {
      setRows(rows.filter((_, rowIndex) => rowIndex !== index));
    }

    function addRow() {
      setRows([...rows, { label: "", href: "/", visible: true, children: [] }]);
    }

    function childrenOf(row: Record<string, unknown>) {
      return (row.children as Record<string, unknown>[] | undefined) ?? [];
    }

    function updateChildren(index: number, next: Record<string, unknown>[]) {
      updateRow(index, { children: next });
    }

    function updateChild(index: number, childIndex: number, patch: Record<string, unknown>) {
      const children = childrenOf(rows[index]);
      updateChildren(
        index,
        children.map((child, position) => (position === childIndex ? { ...child, ...patch } : child)),
      );
    }

    function moveChild(index: number, childIndex: number, direction: -1 | 1) {
      const children = childrenOf(rows[index]);
      const target = childIndex + direction;
      if (target < 0 || target >= children.length) return;
      const next = [...children];
      [next[childIndex], next[target]] = [next[target], next[childIndex]];
      updateChildren(index, next);
    }

    function removeChild(index: number, childIndex: number) {
      updateChildren(
        index,
        childrenOf(rows[index]).filter((_, position) => position !== childIndex),
      );
    }

    function addChild(index: number) {
      updateChildren(index, [
        ...childrenOf(rows[index]),
        { label: "", href: "/", visible: true },
      ]);
    }

    const smallButton =
      "rounded p-1 text-slate-500 transition hover:bg-white disabled:opacity-30";

    return (
      <div className="space-y-3">
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-navy-200 px-3 py-4 text-center text-[11px] text-slate-500">
            Belum ada menu. Tambahkan minimal satu menu utama.
          </p>
        ) : null}

        {rows.map((row, index) => {
          const children = childrenOf(row);
          return (
            <div key={index} className="rounded-xl border border-navy-100 bg-navy-50/40 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Menu {index + 1}
                  {children.length > 0 ? (
                    <span className="rounded-full bg-royal-100 px-1.5 py-0.5 text-[9px] text-royal-700">
                      {children.length} submenu
                    </span>
                  ) : null}
                </span>
                {!readOnly ? (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => moveRow(index, -1)}
                      disabled={index === 0}
                      className={smallButton}
                      aria-label="Naikkan menu"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRow(index, 1)}
                      disabled={index === rows.length - 1}
                      className={smallButton}
                      aria-label="Turunkan menu"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      className="rounded p-1 text-red-500 transition hover:bg-white"
                      aria-label="Hapus menu"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="grid gap-2 sm:grid-cols-[1.2fr_1.4fr_auto]">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-slate-600">Label</label>
                  <input
                    type="text"
                    value={String(row.label ?? "")}
                    onChange={(event) => updateRow(index, { label: event.target.value })}
                    disabled={readOnly}
                    placeholder="Artikel"
                    className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-slate-600">Tautan</label>
                  <input
                    type="text"
                    value={String(row.href ?? "")}
                    onChange={(event) => updateRow(index, { href: event.target.value })}
                    disabled={readOnly}
                    placeholder="/artikel"
                    className="w-full rounded-lg border border-navy-200 bg-white px-2.5 py-2 text-[12px] outline-none focus:border-royal-400"
                  />
                </div>
                <label className="flex items-center gap-2 self-end pb-2 text-[11px] text-navy-800">
                  <input
                    type="checkbox"
                    checked={row.visible !== false}
                    onChange={(event) => updateRow(index, { visible: event.target.checked })}
                    disabled={readOnly}
                    className="h-4 w-4 rounded border-navy-300 text-royal-600"
                  />
                  Tampil
                </label>
              </div>

              <div className="mt-3 rounded-lg border border-dashed border-navy-200 bg-white/60 p-2.5">
                <p className="mb-2 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  <ChevronDown className="h-3 w-3" />
                  Submenu
                </p>

                {children.length === 0 ? (
                  <p className="mb-2 text-[10.5px] text-slate-400">Belum ada submenu.</p>
                ) : null}

                <div className="space-y-2">
                  {children.map((child, childIndex) => (
                    <div
                      key={childIndex}
                      className="flex flex-col gap-2 rounded-lg border border-navy-100 bg-white p-2 sm:flex-row sm:items-center"
                    >
                      <CornerDownRight className="hidden h-3.5 w-3.5 shrink-0 text-navy-300 sm:block" />
                      <input
                        type="text"
                        value={String(child.label ?? "")}
                        onChange={(event) =>
                          updateChild(index, childIndex, { label: event.target.value })
                        }
                        disabled={readOnly}
                        placeholder="Label submenu"
                        className="min-w-0 flex-1 rounded border border-navy-200 px-2 py-1.5 text-[11.5px] outline-none focus:border-royal-400"
                      />
                      <input
                        type="text"
                        value={String(child.href ?? "")}
                        onChange={(event) =>
                          updateChild(index, childIndex, { href: event.target.value })
                        }
                        disabled={readOnly}
                        placeholder="/halaman"
                        className="min-w-0 flex-1 rounded border border-navy-200 px-2 py-1.5 text-[11.5px] outline-none focus:border-royal-400"
                      />
                      <label className="flex shrink-0 items-center gap-1 text-[10.5px] text-navy-700">
                        <input
                          type="checkbox"
                          checked={child.visible !== false}
                          onChange={(event) =>
                            updateChild(index, childIndex, { visible: event.target.checked })
                          }
                          disabled={readOnly}
                          className="h-3.5 w-3.5 rounded border-navy-300 text-royal-600"
                        />
                        Tampil
                      </label>
                      {!readOnly ? (
                        <div className="flex shrink-0 gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveChild(index, childIndex, -1)}
                            disabled={childIndex === 0}
                            className={smallButton}
                            aria-label="Naikkan submenu"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveChild(index, childIndex, 1)}
                            disabled={childIndex === children.length - 1}
                            className={smallButton}
                            aria-label="Turunkan submenu"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeChild(index, childIndex)}
                            className="rounded p-1 text-red-500 transition hover:bg-red-50"
                            aria-label="Hapus submenu"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>

                {!readOnly ? (
                  <button
                    type="button"
                    onClick={() => addChild(index)}
                    className="mt-2 inline-flex items-center gap-1 rounded border border-dashed border-royal-300 px-2 py-1 text-[10.5px] font-semibold text-royal-700 transition hover:bg-royal-50"
                  >
                    <Plus className="h-3 w-3" />
                    Tambah submenu
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}

        {!readOnly ? (
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-royal-300 px-3 py-2 text-[11px] font-semibold text-royal-700 transition hover:bg-royal-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah menu utama
          </button>
        ) : null}
      </div>
    );
  }

  function renderField(field: FieldDef) {
    const value = getPath(values, field.name);
    const error = fieldError(field.name);
    const inputClass = `w-full rounded-lg border bg-white px-3 py-2.5 text-[12.5px] text-navy-900 outline-none transition focus:ring-2 focus:ring-royal-100 ${
      error ? "border-red-300" : "border-navy-200 focus:border-royal-400"
    }`;
    const datalistValues =
      field.name === "category"
        ? Array.from(new Set([...(field.datalist ?? []), ...taxonomy.categories]))
        : field.datalist;

    let control: ReactNode;

    switch (field.type) {
      case "textarea":
      case "markdown":
        control = (
          <textarea
            value={String(value ?? "")}
            onChange={(event) => handleTextChange(field, event.target.value)}
            disabled={readOnly}
            rows={field.rows ?? (field.type === "markdown" ? 12 : 4)}
            placeholder={field.placeholder}
            className={`${inputClass} ${field.type === "markdown" ? "font-mono text-[12px] leading-relaxed" : ""}`}
          />
        );
        break;
      case "json": {
        const raw = typeof value === "string" ? value : JSON.stringify(value ?? {}, null, 2);
        control = (
          <div>
            <textarea
              value={raw}
              onChange={(event) => {
                update(field.name, event.target.value);
                try {
                  JSON.parse(event.target.value || "{}");
                  setJsonErrors((prev) => {
                    const next = { ...prev };
                    delete next[field.name];
                    return next;
                  });
                } catch {
                  setJsonErrors((prev) => ({ ...prev, [field.name]: "JSON tidak valid." }));
                }
              }}
              disabled={readOnly}
              rows={field.rows ?? 12}
              className={`${inputClass} font-mono text-[11.5px] leading-relaxed`}
              spellCheck={false}
            />
            {jsonErrors[field.name] ? (
              <p className="mt-1 text-[10.5px] font-semibold text-red-600">{jsonErrors[field.name]}</p>
            ) : null}
          </div>
        );
        break;
      }
      case "boolean":
        control = (
          <label className="inline-flex items-center gap-2.5 rounded-lg border border-navy-200 bg-white px-3 py-2.5">
            <input
              type="checkbox"
              checked={Boolean(value)}
              onChange={(event) => update(field.name, event.target.checked)}
              disabled={readOnly}
              className="h-4 w-4 rounded border-navy-300 text-royal-600 focus:ring-royal-300"
            />
            <span className="text-[11.5px] font-medium text-navy-800">
              {Boolean(value) ? "Aktif" : "Nonaktif"}
            </span>
          </label>
        );
        break;
      case "select":
        control = (
          <select
            value={String(value ?? "")}
            onChange={(event) => update(field.name, event.target.value)}
            disabled={readOnly}
            className={inputClass}
          >
            <option value="">Pilih…</option>
            {(fieldOptions?.[field.name] ?? field.options)?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );
        break;
      case "number":
        control = (
          <input
            type="number"
            value={typeof value === "number" ? value : String(value ?? "")}
            min={field.min}
            max={field.max}
            onChange={(event) => update(field.name, event.target.value)}
            disabled={readOnly}
            className={inputClass}
          />
        );
        break;
      case "date":
        control = (
          <input
            type="date"
            value={String(value ?? "")}
            onChange={(event) => update(field.name, event.target.value)}
            disabled={readOnly}
            className={inputClass}
          />
        );
        break;
      case "image":
        control = (
          <div className="space-y-2">
            <input
              type="url"
              value={String(value ?? "")}
              onChange={(event) => {
                update(field.name, event.target.value);
                if (field.publicIdField) update(field.publicIdField, "");
              }}
              disabled={readOnly}
              placeholder="/images/... atau https://res.cloudinary.com/..."
              className={inputClass}
            />
            {!readOnly ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPickerTarget({ kind: "field", name: field.name })}
                  className="text-[10.5px] font-semibold text-royal-700 hover:underline"
                >
                  Pilih dari pustaka media
                </button>
                {value && !field.required ? (
                  <button
                    type="button"
                    onClick={() => {
                      update(field.name, "");
                      if (field.publicIdField) update(field.publicIdField, "");
                    }}
                    className="text-[10.5px] font-semibold text-red-600 hover:underline"
                  >
                    Hapus gambar
                  </button>
                ) : null}
              </div>
            ) : null}
            {value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={String(value)}
                alt="Pratinjau gambar"
                className={`max-h-48 rounded-lg border border-navy-100 ${
                  field.imageFit === "contain" ? "bg-navy-50 object-contain" : "object-cover"
                }`}
              />
            ) : (
              <p className="text-[10.5px] text-slate-500">
                Belum ada gambar. Tempel URL aset, pilih dari pustaka media, atau salin tautan dari
                menu Media.
              </p>
            )}
          </div>
        );
        break;
      case "tags": {
        const currentTags = Array.isArray(value) ? (value as string[]) : [];
        control = (
          <div>
            <textarea
              value={Array.isArray(value) ? (value as string[]).join("\n") : String(value ?? "")}
              onChange={(event) =>
                update(
                  field.name,
                  event.target.value
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean),
                )
              }
              disabled={readOnly}
              rows={4}
              placeholder={"Satu item per baris"}
              className={inputClass}
            />
            {taxonomy.tags.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-semibold text-slate-500">Tersedia:</span>
                {taxonomy.tags.map((tag) => {
                  const selected = currentTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      disabled={readOnly || selected}
                      onClick={() => {
                        if (selected) return;
                        update(field.name, [...currentTags, tag]);
                      }}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                        selected
                          ? "bg-royal-100 text-royal-700"
                          : "border border-navy-200 text-navy-700 hover:border-royal-300 hover:text-royal-700"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
        break;
      }
      case "repeater":
        control = renderRepeater(field);
        break;
      case "nav":
        control = renderNav(field);
        break;
      default:
        control = (
          <div>
            <input
              type="text"
              value={String(value ?? "")}
              onChange={(event) => handleTextChange(field, event.target.value)}
              disabled={readOnly}
              placeholder={field.placeholder}
              className={inputClass}
              list={datalistValues ? `datalist-${field.name}` : undefined}
            />
            {datalistValues ? (
              <datalist id={`datalist-${field.name}`}>
                {datalistValues.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            ) : null}
          </div>
        );
    }

    return (
      <div key={field.name} className={field.span === 2 ? "sm:col-span-2" : ""}>
        <label className="mb-1.5 flex items-baseline justify-between gap-2 text-[11.5px] font-semibold text-navy-900">
          {field.label}
          {field.required ? <span className="text-[10px] font-normal text-red-500">wajib</span> : null}
        </label>
        {control}
        {field.help ? <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">{field.help}</p> : null}
        {error ? <p className="mt-1 text-[10.5px] font-semibold text-red-600">{error}</p> : null}
      </div>
    );
  }

  const previewValues = values;

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        <div className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-navy-50 pb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-royal-600">
                {readOnly ? "Lihat konten" : recordId ? "Ubah konten" : "Konten baru"}
              </p>
              <p className="mt-1 text-[12px] text-slate-500">
                {recordId ? `ID ${recordId}` : "Akan tersimpan sebagai draft terlebih dahulu."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={status} />
              {publicHref && status === "published" ? (
                <a
                  href={publicHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-[11px] font-semibold text-navy-800 transition hover:border-royal-300"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Lihat di situs
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => setShowPreview(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 px-3 py-1.5 text-[11px] font-semibold text-navy-800 transition hover:border-royal-300"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Pratinjau
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {meta.fields.map((field) => (field.hidden ? null : renderField(field)))}
          </div>

          {!readOnly ? (
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-navy-50 pt-4">
              <button
                type="button"
                onClick={save}
                disabled={saving || !can.update}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-royal-600 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {saving ? "Menyimpan…" : recordId ? "Simpan perubahan" : "Simpan sebagai draft"}
              </button>
              <Link
                href={`/admin/${moduleKey}`}
                onClick={(event) => {
                  if (dirty && !window.confirm("Perubahan belum disimpan. Tinggalkan halaman?")) {
                    event.preventDefault();
                  }
                }}
                className="rounded-lg border border-navy-200 px-4 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-navy-50"
              >
                Kembali
              </Link>
              {dirty ? (
                <span className="text-[10.5px] text-gold-700">Ada perubahan belum disimpan.</span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <aside className="space-y-4">
        <section className="rounded-2xl border border-navy-100 bg-white p-5">
          <h2 className="text-[12px] font-bold uppercase tracking-[0.1em] text-slate-500">
            Workflow
          </h2>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            Draft → Review → Terbit → Arsip. Perubahan status tercatat di log aktivitas.
          </p>

          {recordId ? (
            <div className="mt-3 space-y-1.5 text-[10.5px] text-slate-500">
              <p>Diperbarui: {friendlyDate(String(values.updatedAt ?? ""))}</p>
              {publishedAt ? <p>Terbit: {friendlyDate(publishedAt)}</p> : null}
            </div>
          ) : null}

          {!readOnly && can.update && recordId ? (
            <div className="mt-4 space-y-2">
              {dirty ? (
                <p className="rounded-md bg-gold-50 px-2.5 py-2 text-[10.5px] text-gold-800">
                  Simpan perubahan sebelum mengubah status.
                </p>
              ) : null}

              {(status === "draft" || status === "review") && (
                <button
                  type="button"
                  disabled={dirty || busyWorkflow}
                  onClick={() => runWorkflow("submit_review")}
                  className="w-full rounded-lg border border-gold-300 bg-gold-50 px-3 py-2.5 text-[12px] font-semibold text-gold-800 transition hover:bg-gold-100 disabled:opacity-50"
                >
                  Ajukan review
                </button>
              )}

              {can.publish && status !== "published" && (
                <button
                  type="button"
                  disabled={dirty || busyWorkflow}
                  onClick={() => setConfirmWorkflow(status === "archived" ? "unarchive" : "publish")}
                  className="w-full rounded-lg bg-emerald-600 px-3 py-2.5 text-[12px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {status === "archived" ? "Pulihkan ke draft" : "Terbitkan sekarang"}
                </button>
              )}

              {can.publish && status === "published" && (
                <button
                  type="button"
                  disabled={dirty || busyWorkflow}
                  onClick={() => setConfirmWorkflow("unpublish")}
                  className="w-full rounded-lg border border-navy-200 px-3 py-2.5 text-[12px] font-semibold text-navy-800 transition hover:bg-navy-50 disabled:opacity-50"
                >
                  Tarik dari publikasi
                </button>
              )}

              {can.publish && status !== "archived" && (
                <button
                  type="button"
                  disabled={dirty || busyWorkflow}
                  onClick={() => setConfirmWorkflow("archive")}
                  className="w-full rounded-lg border border-navy-200 px-3 py-2.5 text-[12px] font-semibold text-navy-700 transition hover:bg-navy-50 disabled:opacity-50"
                >
                  Arsipkan
                </button>
              )}

              {!can.publish ? (
                <p className="text-[10.5px] leading-relaxed text-slate-500">
                  Role Anda dapat menyiapkan dan mengajukan konten. Publikasi dilakukan oleh Admin.
                </p>
              ) : null}
            </div>
          ) : !recordId ? (
            <p className="mt-3 text-[10.5px] leading-relaxed text-slate-500">
              Simpan draft terlebih dahulu untuk mengaktifkan aksi workflow.
            </p>
          ) : null}
        </section>

        {recordId ? (
          <RevisionsPanel
            moduleKey={moduleKey}
            recordId={recordId}
            canRestore={can.restore && !readOnly}
          />
        ) : null}

        {recordId && can.delete && !readOnly ? (
          <section className="rounded-2xl border border-red-100 bg-white p-5">
            <h2 className="text-[12px] font-bold uppercase tracking-[0.1em] text-red-600">
              Zona berbahaya
            </h2>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Menghapus konten akan menyembunyikannya dari dashboard dan website publik
              (soft delete). Revisi sebelumnya tetap tersimpan di riwayat.
            </p>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2.5 text-[12px] font-semibold text-red-600 transition hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Hapus konten
            </button>
          </section>
        ) : null}
      </aside>

      {showPreview ? (
        <div className="fixed inset-0 z-[70] flex justify-end bg-navy-950/40 backdrop-blur-sm">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-navy-950">
                Pratinjau {meta.singular}
              </h2>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-navy-50"
                aria-label="Tutup pratinjau"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Pratinjau data form saat ini. Tampilan publik final mengikuti desain situs.
            </p>

            <div className="mt-5 space-y-4">
              {(() => {
                const title = String(getPath(previewValues, meta.titleField) ?? "");
                const image = String(
                  getPath(previewValues, "thumbnail") ||
                    getPath(previewValues, "poster") ||
                    getPath(previewValues, "image") ||
                    getPath(previewValues, "cover") ||
                    getPath(previewValues, "photo") ||
                    getPath(previewValues, "logo") ||
                    "",
                );
                const summary = String(
                  getPath(previewValues, "excerpt") ||
                    getPath(previewValues, "description") ||
                    getPath(previewValues, "quote") ||
                    getPath(previewValues, "bio") ||
                    "",
                );
                const bodyValue = getPath(previewValues, "content");
                const body = typeof bodyValue === "string" ? bodyValue : "";
                const category = String(
                  getPath(previewValues, "category") ||
                    getPath(previewValues, "album") ||
                    getPath(previewValues, "division") ||
                    getPath(previewValues, "role") ||
                    "",
                );

                return (
                  <>
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt=""
                        className={`aspect-[16/9] w-full rounded-xl ${
                          moduleKey === "mitra"
                            ? "bg-navy-50 object-contain p-6"
                            : "object-cover"
                        }`}
                      />
                    ) : null}
                    {category ? (
                      <span className="inline-flex rounded-full bg-royal-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-royal-700">
                        {category}
                      </span>
                    ) : null}
                    <h3 className="text-balance font-display text-2xl font-semibold leading-tight text-navy-950">
                      {title || "Judul belum diisi"}
                    </h3>
                    {summary ? (
                      <p className="text-[13px] leading-relaxed text-slate-600">{summary}</p>
                    ) : null}
                    {body && !Array.isArray(getPath(previewValues, "content")) ? (
                      <div className="whitespace-pre-wrap rounded-xl border border-navy-100 bg-navy-50/40 p-4 text-[12.5px] leading-relaxed text-navy-900">
                        {body.length > 2500 ? `${body.slice(0, 2500)}…` : body}
                      </div>
                    ) : null}
                    {Array.isArray(getPath(previewValues, "content")) ? (
                      <div className="space-y-2 text-[12.5px] leading-relaxed text-navy-900">
                        {(getPath(previewValues, "content") as string[]).map((paragraph, index) => (
                          <p key={index}>{paragraph}</p>
                        ))}
                      </div>
                    ) : null}

                    <div className="rounded-xl border border-navy-100 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
                        Pratinjau hasil pencarian
                      </p>
                      <p className="mt-2 truncate text-[12px] text-emerald-700">
                        kspmunipi.org{publicHref ?? ""}
                      </p>
                      <p className="mt-1 text-[15px] font-medium leading-snug text-[#1a0dab]">
                        {String(getPath(previewValues, "seo.title") || title || "Judul SEO")}
                      </p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600">
                        {String(
                          getPath(previewValues, "seo.description") ||
                            summary ||
                            "Deskripsi meta akan tampil di sini.",
                        ).slice(0, 180)}
                      </p>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmDelete}
        title="Hapus konten ini?"
        description="Konten akan dihapus dari dashboard dan website publik (soft delete). Riwayat revisi tetap dapat digunakan untuk pemulihan oleh Super Admin."
        confirmLabel="Hapus konten"
        onConfirm={removeRecord}
        onCancel={() => setConfirmDelete(false)}
      />

      <ConfirmDialog
        open={Boolean(confirmWorkflow)}
        tone="default"
        title={
          confirmWorkflow === "publish"
            ? "Terbitkan konten?"
            : confirmWorkflow === "unpublish"
              ? "Tarik konten dari publikasi?"
              : confirmWorkflow === "archive"
                ? "Arsipkan konten?"
                : "Pulihkan konten ke draft?"
        }
        description={
          confirmWorkflow === "publish"
            ? "Konten akan langsung tampil di website publik dan masuk sitemap."
            : "Konten tidak akan tampil di website publik setelah aksi ini."
        }
        confirmLabel="Ya, lanjutkan"
        busy={busyWorkflow}
        onConfirm={() => confirmWorkflow && runWorkflow(confirmWorkflow)}
        onCancel={() => setConfirmWorkflow(null)}
      />

      <MediaPicker
        open={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        onSelect={(url, item) => {
          if (!pickerTarget) return;

          if (pickerTarget.kind === "field") {
            update(pickerTarget.name, url);
            const field = meta?.fields.find((candidate) => candidate.name === pickerTarget.name);
            if (field?.publicIdField && item?.publicId) {
              update(field.publicIdField, item.publicId);
            }
            return;
          }

          const field = meta?.fields.find(
            (candidate) =>
              candidate.type === "repeater" &&
              candidate.repeater?.fields.some(
                (child) => child.name === pickerTarget.name && child.type === "image",
              ),
          );
          if (!field) return;

          const rows = (getPath(values, field.name) as Record<string, unknown>[] | undefined) ?? [];
          const next = rows.map((row, index) =>
            index === pickerTarget.index ? { ...row, [pickerTarget.name]: url } : row,
          );
          update(field.name, next);
        }}
      />

      {toastView}
    </div>
  );
}
