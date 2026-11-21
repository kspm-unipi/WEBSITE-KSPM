import { cn } from "@/lib/cn";
import type { ContentStatus } from "@/lib/validation/common";

const styles: Record<ContentStatus, string> = {
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  review: "bg-gold-50 text-gold-800 border-gold-200",
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  archived: "bg-navy-50 text-navy-600 border-navy-100",
};

const labels: Record<ContentStatus, string> = {
  draft: "Draft",
  review: "Review",
  published: "Terbit",
  archived: "Arsip",
};

export function StatusBadge({ status }: { status: ContentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]",
        styles[status] ?? styles.draft,
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}
