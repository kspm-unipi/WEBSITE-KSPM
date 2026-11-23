"use client";

import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import type { Leader, SiteSettings } from "@content/types";
import { LeaderCard } from "@/components/cards/LeaderCard";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { cn } from "@/lib/cn";

interface LeadershipExplorerProps {
  /** Pengurus pada halaman periode yang sedang dilihat (maksimal 8). */
  leaders: Leader[];
  period: string;
  active: boolean;
  caption: string;
  partNote?: string;
  labels: SiteSettings["labels"];
}

export function LeadershipExplorer({
  leaders,
  period,
  active,
  caption,
  partNote,
  labels,
}: LeadershipExplorerProps) {
  const [filter, setFilter] = useState("Semua");

  const options = useMemo(
    () => [
      "Semua",
      ...Array.from(new Set(leaders.map((leader) => leader.division))),
    ],
    [leaders],
  );

  const filtered = useMemo(
    () =>
      filter === "Semua"
        ? leaders
        : leaders.filter((leader) => leader.division === filter),
    [leaders, filter],
  );

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-slate-500">
            <CalendarDays className="h-4 w-4 text-royal-600" aria-hidden="true" />
            Periode <span className="text-navy-900">{period || "—"}</span>
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em]",
              active
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-600",
            )}
          >
            {active ? "Aktif" : "Arsip"}
          </span>
        </div>
        <p className="text-[12px] font-medium text-slate-500">
          {caption}
          {partNote ? ` ${partNote}` : ""}
        </p>
      </div>

      {options.length > 2 ? (
        <div className="mb-8">
          <FilterTabs
            options={options}
            value={filter}
            onChange={setFilter}
            label="Filter divisi pengurus"
          />
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center text-sm text-slate-500">
          {leaders.length === 0
            ? "Belum ada pengurus untuk periode ini."
            : labels.noResults}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((leader) => (
            <LeaderCard key={leader.id} leader={leader} />
          ))}
        </div>
      )}

      {filter !== "Semua" && leaders.length > 0 ? (
        <p className="mt-4 text-[11.5px] font-medium text-slate-400">
          Menampilkan {filtered.length} dari {leaders.length} pengurus pada halaman ini.
        </p>
      ) : null}
    </div>
  );
}
