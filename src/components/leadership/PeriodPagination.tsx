import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

interface PeriodPaginationProps {
  current: number;
  total: number;
  labels: string[];
}

function hrefFor(page: number): string {
  return page <= 1
    ? "/pengurus#daftar-pengurus"
    : `/pengurus?halaman=${page}#daftar-pengurus`;
}

function pageItems(current: number, total: number): (number | "gap")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const visible = Array.from(
    new Set([1, total, current - 1, current, current + 1]),
  )
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const items: (number | "gap")[] = [];
  let previous = 0;
  for (const page of visible) {
    if (page - previous > 1) items.push("gap");
    items.push(page);
    previous = page;
  }
  return items;
}

const baseButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition";

export function PeriodPagination({ current, total, labels }: PeriodPaginationProps) {
  if (total <= 1) return null;

  const previous = current - 1;
  const next = current + 1;

  return (
    <nav
      aria-label="Navigasi halaman periode pengurus"
      className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-navy-100 pt-6 sm:flex-row"
    >
      <p className="text-[12px] font-medium text-slate-500">
        Halaman {current} dari {total} · Periode {labels[current - 1]}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {previous >= 1 ? (
          <Link
            href={hrefFor(previous)}
            rel="prev"
            aria-label={`Sebelumnya: periode ${labels[previous - 1]}`}
            className={cn(baseButton, "border-navy-100 bg-white text-navy-700 hover:border-royal-300 hover:text-royal-700")}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Sebelumnya
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={cn(baseButton, "cursor-not-allowed border-navy-50 bg-mist text-slate-300")}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Sebelumnya
          </span>
        )}

        {pageItems(current, total).map((item, index) =>
          item === "gap" ? (
            <span key={`gap-${index}`} className="px-1 text-[12px] text-slate-400">
              …
            </span>
          ) : (
            <Link
              key={item}
              href={hrefFor(item)}
              aria-label={`Halaman ${item}: periode ${labels[item - 1]}`}
              aria-current={item === current ? "page" : undefined}
              className={cn(
                "grid h-9 min-w-9 place-items-center rounded-full border px-2.5 text-[12px] font-bold transition",
                item === current
                  ? "border-navy-950 bg-navy-950 text-white"
                  : "border-navy-100 bg-white text-navy-700 hover:border-royal-300 hover:text-royal-700",
              )}
            >
              {item}
            </Link>
          ),
        )}

        {next <= total ? (
          <Link
            href={hrefFor(next)}
            rel="next"
            aria-label={`Berikutnya: periode ${labels[next - 1]}`}
            className={cn(baseButton, "border-navy-100 bg-white text-navy-700 hover:border-royal-300 hover:text-royal-700")}
          >
            Berikutnya
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={cn(baseButton, "cursor-not-allowed border-navy-50 bg-mist text-slate-300")}
          >
            Berikutnya
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
