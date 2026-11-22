"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Instagram,
  Mail,
  Menu,
  MessageCircle,
  X,
} from "lucide-react";
import type { NavLink, SiteSettings } from "@content/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/cn";

interface NavbarProps {
  settings: SiteSettings;
  links: NavLink[];
  cta: NavLink;
}

export function Navbar({ settings, links, cta }: NavbarProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const solid = scrolled || open;
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp,
    settings.cta.whatsappMessage,
  );

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        solid
          ? "border-b border-navy-100/70 bg-white/95 shadow-[0_20px_50px_-40px_rgba(5,15,36,0.8)] backdrop-blur-xl"
          : "border-b border-white/5 bg-transparent",
      )}
    >
      <div className="container-x flex h-[76px] items-center justify-between gap-4">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3"
          aria-label={`${settings.organizationName} - Beranda`}
        >
          <span
            className={cn(
              "grid h-12 w-12 shrink-0 place-items-center rounded-xl p-0 transition-all duration-300",
              solid
                ? "bg-navy-950 ring-1 ring-navy-900/10"
                : "bg-white/10 ring-1 ring-white/20 backdrop-blur",
            )}
          >
            <Image
              src={settings.logo}
              alt={`Logo ${settings.organizationName}`}
              width={96}
              height={96}
              sizes="48px"
              quality={100}
              className="h-full w-full object-contain"
              priority
            />
          </span>
          <span className="leading-tight">
            <span
              className={cn(
                "block font-display text-[17px] font-bold tracking-[0.02em] transition-colors",
                solid ? "text-navy-950" : "text-white",
              )}
            >
              KSPM <span className="text-gold-500">UNIPI</span>
            </span>
            <span
              className={cn(
                "hidden text-[9.5px] font-semibold uppercase tracking-[0.18em] transition-colors sm:block",
                solid ? "text-slate-500" : "text-white/55",
              )}
            >
              Kelompok Studi Pasar Modal
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navigasi utama">
          {links.map((link, index) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);
            const children = link.children ?? [];

            return (
              <div key={`${link.href}-${index}`} className="group relative">
                <Link
                  href={link.href}
                  aria-haspopup={children.length > 0 ? "true" : undefined}
                  className={cn(
                    "relative inline-flex items-center gap-1 rounded-full px-3 py-2 text-[13px] font-semibold transition-colors xl:px-3.5",
                    solid
                      ? active
                        ? "text-royal-700"
                        : "text-navy-800/70 hover:text-royal-700"
                      : active
                        ? "text-gold-300"
                        : "text-white/70 hover:text-white",
                  )}
                >
                  {link.label}
                  {children.length > 0 ? (
                    <ChevronDown className="h-3.5 w-3.5 opacity-70 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
                  ) : null}
                  {active ? (
                    <span
                      className={cn(
                        "absolute inset-x-3 -bottom-[3px] h-[2px] rounded-full",
                        solid ? "bg-royal-600" : "bg-gold-400",
                      )}
                    />
                  ) : null}
                </Link>

                {children.length > 0 ? (
                  <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    <div className="min-w-[216px] rounded-2xl border border-navy-100 bg-white p-2 shadow-[0_24px_60px_-30px_rgba(10,27,58,0.55)]">
                      {children.map((child, childIndex) => (
                        <Link
                          key={`${child.href}-${childIndex}`}
                          href={child.href}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-[12.5px] font-semibold transition-colors",
                            pathname === child.href || pathname.startsWith(`${child.href}/`)
                              ? "bg-royal-50 text-royal-700"
                              : "text-navy-800/80 hover:bg-navy-50 hover:text-royal-700",
                          )}
                        >
                          {child.label}
                          <ArrowUpRight className="h-3.5 w-3.5 text-navy-300" />
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={cta.href}
            className="group hidden items-center gap-1.5 rounded-full bg-gold-400 px-5 py-2.5 text-[13px] font-bold text-navy-950 shadow-[0_10px_30px_-12px_rgba(217,154,27,0.8)] transition hover:bg-gold-300 sm:inline-flex"
          >
            {cta.label}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" />
          </Link>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            className={cn(
              "grid h-11 w-11 place-items-center rounded-full border transition lg:hidden",
              solid
                ? "border-navy-100 text-navy-900 hover:bg-navy-50"
                : "border-white/20 text-white hover:bg-white/10",
            )}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        className={cn(
          "overflow-hidden border-t border-navy-100 bg-white transition-[max-height] duration-300 lg:hidden",
          open ? "max-h-[calc(100dvh-76px)] overflow-y-auto" : "max-h-0 border-t-0",
        )}
      >
        <div className="px-5 pb-8 pt-4 sm:px-8">
          <nav className="flex flex-col" aria-label="Navigasi mobile">
            {links.map((link, index) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href ||
                    pathname.startsWith(`${link.href}/`);
              const children = link.children ?? [];

              return (
                <div key={`${link.href}-${index}`}>
                  <Link
                    href={link.href}
                    className={cn(
                      "flex items-center justify-between border-b border-navy-50 py-3.5 text-[15px] font-semibold transition-colors",
                      active ? "text-royal-700" : "text-navy-900 hover:text-royal-700",
                    )}
                  >
                    {link.label}
                    <ArrowUpRight
                      className={cn(
                        "h-4 w-4",
                        active ? "text-royal-600" : "text-navy-300",
                      )}
                    />
                  </Link>

                  {children.length > 0 ? (
                    <div className="border-b border-navy-50 pb-1.5 pl-4">
                      {children.map((child, childIndex) => (
                        <Link
                          key={`${child.href}-${childIndex}`}
                          href={child.href}
                          className="flex items-center gap-2 py-2 text-[13.5px] font-medium text-navy-800/80 transition-colors hover:text-royal-700"
                        >
                          <span className="h-1 w-1 rounded-full bg-navy-300" />
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>

          <Link
            href={cta.href}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 px-6 py-3.5 text-sm font-bold text-navy-950 transition hover:bg-gold-300"
          >
            {cta.label} KSPM UNIPI
            <ArrowUpRight className="h-4 w-4" />
          </Link>

          <div className="mt-6 space-y-3 rounded-2xl bg-mist p-4 text-[13px] text-navy-800">
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-royal-700">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-royal-700 shadow-sm">
                <MessageCircle className="h-4 w-4" />
              </span>
              {settings.whatsappDisplay}
            </a>
            <a href={`mailto:${settings.email}`} className="flex items-center gap-3 hover:text-royal-700">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-royal-700 shadow-sm">
                <Mail className="h-4 w-4" />
              </span>
              {settings.email}
            </a>
            <a href={settings.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-royal-700">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-royal-700 shadow-sm">
                <Instagram className="h-4 w-4" />
              </span>
              {settings.instagramHandle}
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
