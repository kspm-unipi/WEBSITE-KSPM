"use client";

import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import type { Leader, SiteSettings } from "@content/types";
import { LeaderCard } from "@/components/cards/LeaderCard";
import { FilterTabs } from "@/components/ui/FilterTabs";

interface LeadershipExplorerProps {
  leaders: Leader[];
  periods: string[];
  initialPeriod: string;
  labels: SiteSettings["labels"];
}

export function LeadershipExplorer({
  leaders,
  periods,
  initialPeriod,
  labels,
}: LeadershipExplorerProps) {
  const [period, setPeriod] = useState(
    initialPeriod || periods[0] || leaders[0]?.period || "",
  );
  const [filter, setFilter] = useState("Semua");

  const periodLeaders = useMemo(
    () =>
      leaders
        .filter((leader) => !period || leader.period === period)
        .sort((a, b) => a.order - b.order),
    [leaders, period],
  );

  const options = useMemo(
    () => [
      "Semua",
      ...Array.from(new Set(periodLeaders.map((leader) => leader.division))),
    ],
    [periodLeaders],
  );

  const filtered = useMemo(
    () =>
      filter === "Semua"
        ? periodLeaders
        : periodLeaders.filter((leader) => leader.division === filter),
    [periodLeaders, filter],
  );

  function changePeriod(next: string) {
    setPeriod(next);
    setFilter("Semua");
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {periods.length > 1 ? (
          <label className="inline-flex items-center gap-2.5 text-[12px] font-semibold text-slate-500">
            <CalendarDays className="h-4 w-4 text-royal-600" aria-hidden="true" />
            Periode
            <select
              value={period}
              onChange={(event) => changePeriod(event.target.value)}
              className="rounded-full border border-navy-100 bg-white px-3.5 py-2 text-[12.5px] font-semibold text-navy-900 outline-none transition focus:border-royal-400 focus:ring-2 focus:ring-royal-100"
              aria-label="Pilih periode kepengurusan"
            >
              {periods.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-slate-500">
            <CalendarDays className="h-4 w-4 text-royal-600" aria-hidden="true" />
            Periode {period || "—"}
          </span>
        )}
        <p className="text-[12px] font-medium text-slate-500">
          {filtered.length} pengurus · {period || "—"}
        </p>
      </div>

      <div className="mb-8">
        <FilterTabs
          options={options}
          value={filter}
          onChange={setFilter}
          label="Filter divisi pengurus"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center text-sm text-slate-500">
          {labels.noResults}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((leader) => (
            <LeaderCard key={leader.id} leader={leader} />
          ))}
        </div>
      )}
    </div>
  );
}
