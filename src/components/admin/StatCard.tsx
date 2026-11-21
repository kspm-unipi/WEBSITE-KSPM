import Link from "next/link";
import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: number;
  hint?: string;
  icon: ReactNode;
  href?: string;
}

export function StatCard({ label, value, hint, icon, href }: StatCardProps) {
  const body = (
    <div className="group flex h-full items-start justify-between gap-4 rounded-2xl border border-navy-100 bg-white p-5 transition hover:border-royal-200 hover:shadow-card">
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
          {label}
        </p>
        <p className="mt-2 font-display text-[30px] font-semibold leading-none text-navy-950">
          {value.toLocaleString("id-ID")}
        </p>
        {hint ? <p className="mt-2 text-[10.5px] text-slate-500">{hint}</p> : null}
      </div>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy-950 text-gold-300 transition group-hover:bg-royal-600 group-hover:text-white">
        {icon}
      </span>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {body}
      </Link>
    );
  }

  return body;
}
