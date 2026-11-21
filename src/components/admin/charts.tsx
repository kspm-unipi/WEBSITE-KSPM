import Link from "next/link";
import { cn } from "@/lib/cn";

export interface ChartPoint {
  label: string;
  value: number;
}

export function ColumnChart({
  data,
  tone = "royal",
}: {
  data: ChartPoint[];
  tone?: "royal" | "gold";
}) {
  const max = Math.max(1, ...data.map((point) => point.value));

  return (
    <div className="flex h-[190px] items-end gap-2 sm:gap-3">
      {data.map((point) => (
        <div
          key={point.label}
          className="flex h-full flex-1 flex-col items-center justify-end gap-2"
        >
          <span className="text-[10px] font-bold text-navy-700">{point.value}</span>
          <div className="flex w-full flex-1 items-end">
            <div
              className={cn(
                "w-full rounded-t-lg transition-all",
                tone === "gold"
                  ? "bg-gradient-to-t from-gold-600 to-gold-300"
                  : "bg-gradient-to-t from-royal-700 to-royal-400",
              )}
              style={{
                height: `${Math.max(4, Math.round((point.value / max) * 100))}%`,
              }}
              title={`${point.label}: ${point.value}`}
            />
          </div>
          <span className="text-[10px] font-medium text-slate-500">{point.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Sparkline({
  data,
  label,
}: {
  data: ChartPoint[];
  label: string;
}) {
  const width = 340;
  const height = 96;
  const padX = 8;
  const padY = 12;
  const max = Math.max(1, ...data.map((point) => point.value));
  const step = data.length > 1 ? (width - padX * 2) / (data.length - 1) : 0;

  const points = data.map((point, index) => [
    padX + index * step,
    height - padY - (point.value / max) * (height - padY * 2),
  ]);

  const line = points
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${padX},${height - padY} ${line} ${(width - padX).toFixed(1)},${height - padY}`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
        className="h-24 w-full"
      >
        <defs>
          <linearGradient id="adminSparkArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3348e6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#3348e6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#adminSparkArea)" />
        <polyline
          points={line}
          fill="none"
          stroke="#3348e6"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map(([x, y], index) => (
          <circle
            key={index}
            cx={x}
            cy={y}
            r="2.3"
            fill="#ffffff"
            stroke="#3348e6"
            strokeWidth="1.5"
          />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[9.5px] text-slate-400">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

export function BarList({
  items,
  emptyText,
  tone = "royal",
}: {
  items: { label: string; value: number; href?: string }[];
  emptyText: string;
  tone?: "royal" | "gold";
}) {
  const max = Math.max(1, ...items.map((item) => item.value));

  if (items.length === 0 || items.every((item) => item.value === 0)) {
    return (
      <p className="py-8 text-center text-[12px] text-slate-500">{emptyText}</p>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const body = (
          <>
            <div className="flex items-center justify-between gap-3 text-[11.5px]">
              <span className="truncate font-semibold text-navy-900">{item.label}</span>
              <span className="shrink-0 text-slate-500">{item.value}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-navy-50">
              <div
                className={cn(
                  "h-full rounded-full",
                  tone === "gold"
                    ? "bg-gradient-to-r from-gold-600 to-gold-400"
                    : "bg-gradient-to-r from-royal-700 to-royal-400",
                )}
                style={{ width: `${Math.max(4, (item.value / max) * 100)}%` }}
              />
            </div>
          </>
        );

        return (
          <li key={item.label}>
            {item.href ? (
              <Link href={item.href} className="block rounded-lg">
                {body}
              </Link>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );
}
