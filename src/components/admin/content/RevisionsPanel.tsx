"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { History, RotateCcw } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { useToast } from "@/components/admin/Toast";

interface Revision {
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

export function RevisionsPanel({
  moduleKey,
  recordId,
  canRestore = false,
}: {
  moduleKey: string;
  recordId: string;
  canRestore?: boolean;
}) {
  const router = useRouter();
  const { showToast, toastView } = useToast();
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<Revision | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/content/${moduleKey}/${recordId}/revisions`);
      const result = (await response.json()) as {
        ok: boolean;
        error?: string;
        data?: { revisions?: Revision[] };
      };

      if (!response.ok || !result.ok) throw new Error(result.error ?? "Gagal memuat revisi.");
      setRevisions(result.data?.revisions ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat revisi.");
    } finally {
      setLoading(false);
    }
  }, [moduleKey, recordId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function restore(revision: Revision) {
    setBusy(true);

    try {
      const response = await fetch(
        `/api/admin/content/${moduleKey}/${recordId}/revisions/${revision.id}/restore`,
        { method: "POST" },
      );
      const result = (await response.json()) as { ok: boolean; error?: string };

      if (!response.ok || !result.ok) throw new Error(result.error ?? "Gagal memulihkan revisi.");

      showToast("success", "Revisi dipulihkan. Muat ulang halaman untuk melihat data terbaru.");
      setConfirm(null);
      router.refresh();
      await load();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Gagal memulihkan revisi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-navy-100 bg-white p-5">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-royal-600" aria-hidden="true" />
        <h2 className="text-[12px] font-bold uppercase tracking-[0.1em] text-slate-500">
          Riwayat revisi
        </h2>
      </div>

      <div className="mt-3">
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-10 animate-pulse rounded-lg bg-navy-50" />
            ))}
          </div>
        ) : error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>
        ) : revisions.length === 0 ? (
          <p className="text-[11px] text-slate-500">Belum ada revisi tercatat.</p>
        ) : (
          <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {revisions.map((revision, index) => (
              <li
                key={revision.id}
                className="rounded-lg border border-navy-100 px-3 py-2.5"
              >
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
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Pulihkan
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        tone="default"
        title="Pulihkan versi ini?"
        description="Isi konten akan dikembalikan ke versi revisi yang dipilih. Status workflow dan tanggal terbit tetap seperti saat ini, dan pemulihan akan tercatat sebagai revisi baru."
        confirmLabel="Pulihkan revisi"
        busy={busy}
        onConfirm={() => confirm && restore(confirm)}
        onCancel={() => setConfirm(null)}
      />

      {toastView}
    </section>
  );
}
