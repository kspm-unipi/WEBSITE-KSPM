"use client";

import { useCallback, useEffect, useState } from "react";
import { History, Loader2, RotateCcw } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import type { SectionRow } from "@/lib/admin/page-service";

interface SectionRevision {
  id: string;
  action: string;
  title: string;
  actorName: string;
  createdAt: string;
}

const actionLabels: Record<string, string> = {
  create: "Dibuat",
  update: "Diperbarui",
  delete: "Dihapus",
  restore: "Dipulihkan",
  workflow: "Status berubah",
};

export function SectionRevisions({
  pageId,
  sectionId,
  canRestore,
  onRestored,
}: {
  pageId: string;
  sectionId: string;
  canRestore: boolean;
  onRestored: (section: SectionRow) => void;
}) {
  const [revisions, setRevisions] = useState<SectionRevision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<SectionRevision | null>(null);
  const [busy, setBusy] = useState(false);
  const [restoreError, setRestoreError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/pages/${pageId}/sections/${sectionId}/revisions`, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: { revisions?: SectionRevision[] } }
        | null;
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error ?? "Gagal memuat revisi seksi.");
      }
      setRevisions(payload.data?.revisions ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat revisi seksi.");
    } finally {
      setLoading(false);
    }
  }, [pageId, sectionId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function restore(revision: SectionRevision) {
    setBusy(true);
    setRestoreError("");
    try {
      const response = await fetch(
        `/api/admin/pages/${pageId}/sections/${sectionId}/revisions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revisionId: revision.id }),
        },
      );
      const payload = (await response.json().catch(() => null)) as
        | { ok: boolean; error?: string; data?: { section?: SectionRow } }
        | null;
      if (!response.ok || !payload?.ok || !payload.data?.section) {
        throw new Error(payload?.error ?? "Gagal memulihkan revisi seksi.");
      }
      onRestored(payload.data.section);
      setConfirm(null);
      await load();
    } catch (cause) {
      setRestoreError(cause instanceof Error ? cause.message : "Gagal memulihkan revisi seksi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-bold text-navy-900">
          <History className="h-3.5 w-3.5 text-royal-600" />
          Riwayat perubahan seksi
        </p>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="text-[10.5px] font-semibold text-royal-700 hover:underline disabled:opacity-50"
        >
          Muat ulang
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-[11px] font-semibold text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-royal-600" />
          Memuat riwayat…
        </div>
      ) : error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>
      ) : revisions.length === 0 ? (
        <p className="rounded-lg bg-mist/60 px-3 py-2 text-[11px] text-slate-500">
          Belum ada revisi tercatat untuk seksi ini.
        </p>
      ) : (
        <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {revisions.map((revision, index) => (
            <li key={revision.id} className="rounded-lg border border-navy-100 bg-white px-3 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-navy-900">
                    {actionLabels[revision.action] ?? revision.action}
                    {index === 0 ? (
                      <span className="ml-1.5 rounded bg-royal-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-royal-700">
                        terbaru
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-slate-500">
                    {revision.actorName || "Sistem"} ·{" "}
                    {revision.createdAt
                      ? new Intl.DateTimeFormat("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(revision.createdAt))
                      : "—"}
                  </p>
                </div>
                {canRestore && index !== 0 ? (
                  <button
                    type="button"
                    onClick={() => setConfirm(revision)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-navy-200 px-2 py-1 text-[10px] font-semibold text-navy-700 transition hover:border-royal-300 hover:text-royal-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Pulihkan
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {restoreError ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{restoreError}</p>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirm)}
        tone="default"
        title="Pulihkan versi seksi ini?"
        description="Konten dan desain seksi akan dikembalikan ke versi revisi yang dipilih. Status terbit dan urutan seksi tetap seperti saat ini, dan pemulihan tercatat sebagai revisi baru."
        confirmLabel="Pulihkan revisi"
        busy={busy}
        onConfirm={() => confirm && void restore(confirm)}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
