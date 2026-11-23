"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarRange,
  ExternalLink,
  Loader2,
  Save,
  Send,
  Users,
} from "lucide-react";
import type { LeadershipPage } from "@content/types";
import type { ContentStatus } from "@/lib/validation/common";
import { applyLeadershipTokens } from "@/lib/leadership-text";
import { useToast } from "@/components/admin/Toast";

interface PeriodOption {
  id: string;
  label: string;
  active: boolean;
  leaderCount: number;
}

interface LeadershipPageEditorProps {
  pageId: string;
  initialContent: LeadershipPage;
  initialStatus: ContentStatus;
  publishedAt?: string;
  periods: PeriodOption[];
  canEdit: boolean;
  canPublish: boolean;
}

const statusLabels: Record<ContentStatus, string> = {
  draft: "Draft",
  review: "Menunggu review",
  published: "Terbit",
  archived: "Arsip",
};

const statusClasses: Record<ContentStatus, string> = {
  draft: "bg-navy-50 text-navy-700",
  review: "bg-amber-50 text-amber-700",
  published: "bg-emerald-50 text-emerald-700",
  archived: "bg-slate-100 text-slate-600",
};

const inputClass =
  "w-full rounded-lg border border-navy-100 bg-white px-3 py-2 text-[12.5px] text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100 disabled:bg-mist";

function friendlyDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function LeadershipPageEditor({
  pageId,
  initialContent,
  initialStatus,
  publishedAt,
  periods,
  canEdit,
  canPublish,
}: LeadershipPageEditorProps) {
  const router = useRouter();
  const { showToast, toastView } = useToast();

  const [content, setContent] = useState<LeadershipPage>(initialContent);
  const [status, setStatus] = useState<ContentStatus>(initialStatus);
  const [published, setPublished] = useState(publishedAt ?? "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyWorkflow, setBusyWorkflow] = useState(false);

  const previewPeriod =
    periods.find((period) => period.label === content.defaultPeriod) ?? periods[0];
  const previewLabel = previewPeriod?.label ?? "";
  const previewCount = previewPeriod?.leaderCount ?? 0;
  const previewBadge = applyLeadershipTokens(
    content.periodBadge ?? "",
    previewLabel,
    previewCount,
  );
  const previewCaption = applyLeadershipTokens(
    content.periodCaption ?? "",
    previewLabel,
    previewCount,
  );

  const busy = saving || busyWorkflow;

  function patch(partial: Partial<LeadershipPage>) {
    setContent((previous) => ({ ...previous, ...partial }));
    setDirty(true);
  }

  function patchIntro(partial: Partial<LeadershipPage["intro"]>) {
    setContent((previous) => ({
      ...previous,
      intro: { ...previous.intro, ...partial },
    }));
    setDirty(true);
  }

  function validate(): string | null {
    if (content.intro.title.trim().length < 3) {
      return "Judul intro minimal 3 karakter.";
    }
    if (content.intro.description.trim().length < 10) {
      return "Deskripsi intro minimal 10 karakter.";
    }
    if (!(content.periodBadge ?? "").trim()) {
      return "Badge periode wajib diisi.";
    }
    if (!(content.periodCaption ?? "").trim()) {
      return "Keterangan periode wajib diisi.";
    }
    if (content.joinNote.trim().length < 10) {
      return "Catatan ajakan bergabung minimal 10 karakter.";
    }
    return null;
  }

  async function persist(): Promise<boolean> {
    if (!canEdit) {
      showToast("error", "Role Anda hanya dapat melihat halaman ini.");
      return false;
    }

    const problem = validate();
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
            data?: { status?: ContentStatus; publishedAt?: string };
            details?: { fieldErrors?: Record<string, string[]> };
          }
        | null;

      if (!response.ok || !result?.ok) {
        const details = result?.details?.fieldErrors;
        const firstDetail = details
          ? Object.values(details).flat().filter(Boolean)[0]
          : "";
        showToast(
          "error",
          firstDetail || result?.error || "Gagal menyimpan halaman Pengurus.",
        );
        return false;
      }

      setDirty(false);
      if (result.data?.status) setStatus(result.data.status);
      setPublished(result.data?.publishedAt ?? new Date().toISOString());
      showToast("success", "Perubahan halaman Pengurus tersimpan.");
      router.refresh();
      return true;
    } catch (error) {
      showToast(
        "error",
        error instanceof Error ? error.message : "Gagal menyimpan halaman.",
      );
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
      const response = await fetch(
        `/api/admin/content/halaman/${pageId}/workflow`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action }),
        },
      );
      const result = (await response.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: { status?: ContentStatus } }
        | null;

      if (!response.ok || !result?.ok) {
        throw new Error(result?.error ?? "Aksi publikasi gagal.");
      }

      if (result.data?.status) setStatus(result.data.status);
      showToast(
        "success",
        action === "publish"
          ? "Halaman Pengurus diterbitkan ke website publik."
          : "Halaman Pengurus dikembalikan menjadi draft.",
      );
      router.refresh();
    } catch (error) {
      showToast(
        "error",
        error instanceof Error ? error.message : "Aksi publikasi gagal.",
      );
    } finally {
      setBusyWorkflow(false);
    }
  }

  return (
    <div className="space-y-5">
      {toastView}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Situs · Halaman Pengurus
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Kelola Halaman Pengurus
          </h1>
          <p className="mt-1.5 max-w-3xl text-[12px] leading-relaxed text-slate-500">
            Ubah judul dan deskripsi intro, badge periode, keterangan jumlah
            pengurus, serta periode yang tampil pertama di halaman /pengurus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em] ${statusClasses[status]}`}
          >
            {statusLabels[status]}
          </span>
          <Link
            href="/pengurus"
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
          className={`text-[10.5px] font-semibold ${
            dirty ? "text-amber-700" : "text-emerald-700"
          }`}
        >
          {dirty ? "Ada perubahan belum disimpan." : "Semua perubahan tersimpan."}
        </span>
        <span className="ml-auto text-[10px] text-slate-500">
          Terakhir terbit: {friendlyDate(published)}
        </span>
      </div>

      {status !== "published" ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
          Halaman berstatus <strong>{statusLabels[status]}</strong>. Perubahan
          baru tampil di website publik setelah Anda menekan{" "}
          <strong>Simpan &amp; terbitkan</strong>.
        </div>
      ) : null}

      <fieldset disabled={!canEdit} className="m-0 min-w-0 space-y-5 border-0 p-0">
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="space-y-5">
            <section className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
              <h2 className="font-display text-[16px] font-semibold text-navy-950">
                Intro halaman
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                Tampil di hero paling atas bersama badge periode. Gunakan{" "}
                <code className="rounded bg-mist px-1">{"{periode}"}</code> agar
                tahun otomatis mengikuti periode yang sedang dilihat.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Label kecil (eyebrow)
                  </span>
                  <input
                    type="text"
                    value={content.intro.eyebrow}
                    onChange={(event) =>
                      patchIntro({ eyebrow: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Kata disorot (opsional)
                  </span>
                  <input
                    type="text"
                    value={content.intro.highlight ?? ""}
                    onChange={(event) =>
                      patchIntro({ highlight: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <label className="mt-3 block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Judul intro
                </span>
                <input
                  type="text"
                  value={content.intro.title}
                  onChange={(event) =>
                    patchIntro({ title: event.target.value })
                  }
                  className={inputClass}
                />
              </label>

              <label className="mt-3 block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Deskripsi intro
                </span>
                <textarea
                  value={content.intro.description}
                  onChange={(event) =>
                    patchIntro({ description: event.target.value })
                  }
                  rows={4}
                  className={inputClass}
                />
              </label>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Badge periode (hero)
                  </span>
                  <input
                    type="text"
                    value={content.periodBadge ?? ""}
                    onChange={(event) =>
                      patch({ periodBadge: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Keterangan di atas kartu
                  </span>
                  <input
                    type="text"
                    value={content.periodCaption ?? ""}
                    onChange={(event) =>
                      patch({ periodCaption: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="mt-3 rounded-xl border border-navy-100 bg-mist/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
                <p className="font-semibold text-navy-900">Pratinjau</p>
                <p className="mt-1">{previewBadge || "—"}</p>
                <p>{previewCaption || "—"}</p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Token: <code>{"{periode}"}</code> = periode yang dilihat,{" "}
                  <code>{"{jumlah}"}</code> = jumlah pengurus periode tersebut.
                </p>
              </div>

              <label className="mt-4 block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Catatan ajakan bergabung
                </span>
                <textarea
                  value={content.joinNote}
                  onChange={(event) => patch({ joinNote: event.target.value })}
                  rows={3}
                  className={inputClass}
                />
              </label>
            </section>
          </div>

          <div className="space-y-5">
            <section className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
              <h2 className="font-display text-[15px] font-semibold text-navy-950">
                Navigasi periode
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                Halaman /pengurus menampilkan satu periode per halaman. Secara
                bawaan periode terbaru otomatis tampil pertama; pilih periode
                tertentu hanya jika ingin menimpanya.
              </p>

              <label className="mt-4 block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Periode yang tampil pertama
                </span>
                <select
                  value={content.defaultPeriod ?? ""}
                  onChange={(event) =>
                    patch({ defaultPeriod: event.target.value })
                  }
                  className={inputClass}
                >
                  <option value="">Otomatis (periode terbaru)</option>
                  {periods.map((period) => (
                    <option key={period.id} value={period.label}>
                      {period.label} · {period.active ? "Aktif" : "Arsip"} ·{" "}
                      {period.leaderCount} pengurus
                    </option>
                  ))}
                </select>
              </label>

              <div className="mt-4 grid gap-2">
                <Link
                  href="/admin/pengurus"
                  className="flex items-center justify-between rounded-xl border border-navy-100 px-3.5 py-2.5 text-[11.5px] font-semibold text-navy-900 transition hover:bg-mist"
                >
                  <span className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-royal-600" />
                    Kelola pengurus, foto &amp; urutan
                  </span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/admin/periode"
                  className="flex items-center justify-between rounded-xl border border-navy-100 px-3.5 py-2.5 text-[11.5px] font-semibold text-navy-900 transition hover:bg-mist"
                >
                  <span className="flex items-center gap-2">
                    <CalendarRange className="h-3.5 w-3.5 text-royal-600" />
                    Tambah / arsipkan periode
                  </span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </section>

            <section className="rounded-2xl border border-navy-100 bg-white p-5 text-[11.5px] leading-relaxed text-slate-500 shadow-sm">
              <h2 className="font-display text-[15px] font-semibold text-navy-950">
                Cara kerja halaman
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-4">
                <li>Seluruh pengurus satu periode tampil di halaman periode tersebut, tanpa batas jumlah.</li>
                <li>Periode berbeda tidak pernah dicampur dalam satu halaman.</li>
                <li>Nomor halaman, Previous, dan Next memakai URL /pengurus.</li>
                <li>Periode arsip tetap tampil selama menyimpan pengurus.</li>
                <li>Periode aktif baru tetap tampil walau belum punya pengurus.</li>
                <li>Menambah periode baru tidak perlu mengubah kode atau deploy ulang.</li>
              </ul>
            </section>
          </div>
        </div>
      </fieldset>
    </div>
  );
}
