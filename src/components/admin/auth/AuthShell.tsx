import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Sparkles, Users } from "lucide-react";
import { settings } from "@content/08-SETTINGS";
import { ADMIN_LOGO_ALT, ADMIN_LOGO_SRC } from "../branding";

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-navy-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute inset-0 bg-grid opacity-40" aria-hidden="true" />
        <div
          className="absolute -right-24 top-24 h-96 w-96 rounded-full bg-royal-600/25 blur-[130px]"
          aria-hidden="true"
        />
        <div
          className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-gold-500/10 blur-[110px]"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-xl bg-white/10 p-0 ring-1 ring-white/15">
            <Image
              src={ADMIN_LOGO_SRC}
              alt={ADMIN_LOGO_ALT}
              width={112}
              height={112}
              sizes="56px"
              quality={100}
              className="h-full w-full object-contain"
            />
          </span>
          <span>
            <span className="block font-display text-lg font-bold">
              KSPM <span className="text-gold-400">UNIPI</span>
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
              Dashboard Administrator
            </span>
          </span>
        </div>

        <div className="relative max-w-md">
          <p className="eyebrow-light">
            <span className="eyebrow-line" aria-hidden="true" />
            Panel Pengurus
          </p>
          <h1 className="mt-4 text-balance font-display text-3xl font-semibold leading-[1.15] tracking-[-0.02em] xl:text-[38px]">
            Satu dashboard untuk seluruh website KSPM UNIPI.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/55">
            Kelola artikel, kegiatan, program kerja, pengurus, galeri, halaman,
            dan pengaturan situs tanpa menyentuh kode.
          </p>

          <ul className="mt-8 space-y-4 text-[13px] text-white/65">
            <li className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-gold-300 ring-1 ring-white/10">
                <ShieldCheck className="h-4 w-4" />
              </span>
              Akses berbasis peran dengan audit log.
            </li>
            <li className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-gold-300 ring-1 ring-white/10">
                <Sparkles className="h-4 w-4" />
              </span>
              Alur kerja draft sampai terbit yang terkendali.
            </li>
            <li className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-gold-300 ring-1 ring-white/10">
                <Users className="h-4 w-4" />
              </span>
              Kolaborasi pengurus dalam satu tempat.
            </li>
          </ul>
        </div>

        <p className="relative text-[11px] text-white/30">
          {settings.footer.copyright}
        </p>
      </aside>

      <div className="flex min-h-screen items-center justify-center bg-mist px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy-950 p-0">
              <Image
                src={ADMIN_LOGO_SRC}
                alt={ADMIN_LOGO_ALT}
                width={96}
                height={96}
                sizes="48px"
                quality={100}
                className="h-full w-full object-contain"
              />
            </span>
            <span>
              <span className="block font-display text-base font-bold text-navy-950">
                KSPM <span className="text-gold-600">UNIPI</span>
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Dashboard Administrator
              </span>
            </span>
          </div>

          <div className="rounded-[2rem] border border-navy-100 bg-white p-7 shadow-soft sm:p-9">
            <h2 className="font-display text-2xl font-semibold text-navy-950">
              {title}
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
              {description}
            </p>

            <div className="mt-7">{children}</div>
          </div>

          {footer ? <div className="mt-6">{footer}</div> : null}

          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 text-[12px] font-semibold text-slate-500 transition hover:text-royal-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke website
          </Link>
        </div>
      </div>
    </div>
  );
}
