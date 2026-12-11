"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderOpen,
  Frame,
  Handshake,
  Hash,
  Images,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareQuote,
  Navigation as NavigationIcon,
  Palette,
  PanelTop,
  Plug,
  Settings,
  Tags,
  Users,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { roleLabels, type Permission } from "@/lib/auth/permissions";
import type { AdminRole } from "@/lib/validation/common";
import { ADMIN_LOGO_ALT, ADMIN_LOGO_SRC } from "./branding";
import { AdminSearch } from "./AdminSearch";

interface AdminShellUser {
  name: string;
  email: string;
  role: AdminRole;
  avatar?: string;
}

interface AdminShellProps {
  user: AdminShellUser;
  permissions: Permission[];
  pendingReviews: number;
  children: ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
}

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Ringkasan",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
        permission: "dashboard.view",
      },
      {
        label: "Aktivitas",
        href: "/admin/aktivitas",
        icon: Activity,
        permission: "activity.read",
      },
    ],
  },
  {
    label: "Konten",
    items: [
      { label: "Artikel", href: "/admin/artikel", icon: FileText, permission: "content.read" },
      { label: "Kategori", href: "/admin/kategori", icon: Tags, permission: "content.read" },
      { label: "Tag", href: "/admin/tag", icon: Hash, permission: "content.read" },
      { label: "Kegiatan", href: "/admin/kegiatan", icon: CalendarDays, permission: "content.read" },
      { label: "Program Kerja", href: "/admin/program-kerja", icon: BriefcaseBusiness, permission: "content.read" },
      { label: "Pengurus", href: "/admin/pengurus", icon: Users, permission: "content.read" },
      { label: "Periode Kepengurusan", href: "/admin/periode", icon: CalendarRange, permission: "content.read" },
      { label: "Galeri", href: "/admin/galeri", icon: Images, permission: "content.read" },
      { label: "Testimoni", href: "/admin/testimoni", icon: MessageSquareQuote, permission: "content.read" },
      { label: "Kolaborasi & Mitra", href: "/admin/mitra", icon: Handshake, permission: "content.read" },
      { label: "Banner", href: "/admin/banner", icon: Megaphone, permission: "content.read" },
    ],
  },
  {
    label: "Situs",
    items: [
      { label: "Halaman", href: "/admin/halaman", icon: PanelTop, permission: "pages.manage" },
      { label: "Halaman Tentang", href: "/admin/halaman-tentang", icon: BookOpen, permission: "pages.manage" },
      { label: "Halaman Pengurus", href: "/admin/halaman-pengurus", icon: Users, permission: "pages.manage" },
      { label: "Gambar Utama", href: "/admin/gambar-utama", icon: Frame, permission: "pages.manage" },
      { label: "Navigasi", href: "/admin/navigasi", icon: NavigationIcon, permission: "navigation.manage" },
      { label: "Tampilan", href: "/admin/tampilan", icon: Palette, permission: "theme.manage" },
      { label: "Pengaturan", href: "/admin/pengaturan", icon: Settings, permission: "settings.manage" },
    ],
  },
  {
    label: "Aset",
    items: [
      { label: "Media", href: "/admin/media", icon: FolderOpen, permission: "media.read" },
    ],
  },
  {
    label: "Sistem",
    items: [
      { label: "Pengguna", href: "/admin/pengguna", icon: UsersRound, permission: "users.manage" },
      {
        label: "Pengaturan Integrasi",
        href: "/admin/integrasi",
        icon: Plug,
        permission: "integrations.manage",
      },
    ],
  },
];

const segmentLabels: Record<string, string> = {
  admin: "Dashboard",
  artikel: "Artikel",
  kategori: "Kategori",
  tag: "Tag",
  kegiatan: "Kegiatan",
  "program-kerja": "Program Kerja",
  pengurus: "Pengurus",
  periode: "Periode Kepengurusan",
  galeri: "Galeri",
  testimoni: "Testimoni",
  mitra: "Kolaborasi & Mitra",
  banner: "Banner",
  halaman: "Halaman",
  "halaman-tentang": "Halaman Tentang",
  "halaman-pengurus": "Halaman Pengurus",
  "gambar-utama": "Gambar Utama",
  navigasi: "Navigasi",
  tampilan: "Tampilan",
  pengaturan: "Pengaturan",
  media: "Media",
  pengguna: "Pengguna",
  integrasi: "Pengaturan Integrasi",
  aktivitas: "Aktivitas",
  baru: "Baru",
  section: "Section",
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function AdminShell({
  user,
  permissions,
  pendingReviews,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const allowedGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => permissions.includes(item.permission)),
    }))
    .filter((group) => group.items.length > 0);

  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((segment, index) => ({
    label: segmentLabels[segment] ?? segment,
    href: `/${segments.slice(0, index + 1).join("/")}`,
  }));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-[72px] shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <Link href="/admin" className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/10 p-0 ring-1 ring-white/15">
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
            <span className="block font-display text-[15px] font-bold text-white">
              KSPM <span className="text-gold-400">UNIPI</span>
            </span>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">
              Dashboard
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup menu"
          className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Navigasi dashboard">
        {allowedGroups.map((group) => (
          <div key={group.label} className="mb-6">
            <p className="px-3 pb-2 text-[9.5px] font-bold uppercase tracking-[0.18em] text-white/30">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12.5px] font-semibold transition",
                        active
                          ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          : "text-white/55 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-gold-300" : "text-white/35",
                        )}
                      />
                      {item.label}
                      {item.href === "/admin/aktivitas" && pendingReviews > 0 ? (
                        <span className="ml-auto rounded-full bg-gold-400 px-1.5 py-0.5 text-[9px] font-bold text-navy-950">
                          {pendingReviews}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-gold-400 text-[11px] font-bold text-navy-950">
            {user.avatar ? (
              <Image
                src={user.avatar}
                alt=""
                width={36}
                height={36}
                className="h-full w-full object-cover"
              />
            ) : (
              initials(user.name)
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-white">{user.name}</p>
            <p className="text-[10px] text-white/40">{roleLabels[user.role]}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            aria-label="Keluar"
            title="Keluar"
            className="grid h-8 w-8 place-items-center rounded-lg text-white/40 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex items-center justify-center gap-1.5 rounded-lg py-2 text-[10.5px] font-semibold text-white/35 transition hover:text-white/70"
        >
          Lihat website publik
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-mist">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] bg-navy-950 lg:block">
        {sidebar}
      </aside>

      {mobileOpen ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[280px] bg-navy-950 lg:hidden">
            {sidebar}
          </aside>
        </>
      ) : null}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-navy-100/80 bg-white/90 backdrop-blur-xl">
          <div className="flex h-[64px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
              className="grid h-10 w-10 place-items-center rounded-xl border border-navy-100 text-navy-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 md:flex">
              {crumbs.map((crumb, index) => (
                <span key={crumb.href} className="flex min-w-0 items-center gap-1.5">
                  {index > 0 ? (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-navy-300" />
                  ) : null}
                  {index === crumbs.length - 1 ? (
                    <span className="truncate text-[12.5px] font-bold text-navy-950">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="truncate text-[12.5px] font-medium text-slate-500 transition hover:text-royal-700"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </span>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <AdminSearch />

              <Link
                href="/admin/aktivitas"
                aria-label={
                  pendingReviews > 0
                    ? `${pendingReviews} konten menunggu review`
                    : "Aktivitas terbaru"
                }
                className="relative grid h-10 w-10 place-items-center rounded-xl border border-navy-100 text-navy-700 transition hover:bg-mist"
              >
                <Bell className="h-4 w-4" />
                {pendingReviews > 0 ? (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold-400 px-1 text-[9px] font-bold text-navy-950">
                    {pendingReviews > 9 ? "9+" : pendingReviews}
                  </span>
                ) : null}
              </Link>

              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((value) => !value)}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 rounded-full border border-navy-100 bg-white py-1 pl-1 pr-2.5 transition hover:bg-mist"
                >
                  <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-navy-950 text-[10px] font-bold text-gold-300">
                    {user.avatar ? (
                      <Image
                        src={user.avatar}
                        alt=""
                        width={32}
                        height={32}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      initials(user.name)
                    )}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-[130px] truncate text-[11.5px] font-bold text-navy-950">
                      {user.name}
                    </span>
                    <span className="block text-[9.5px] text-slate-500">
                      {roleLabels[user.role]}
                    </span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {profileOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-2xl"
                  >
                    <div className="border-b border-navy-50 px-4 py-3">
                      <p className="text-[12.5px] font-bold text-navy-950">{user.name}</p>
                      <p className="truncate text-[10.5px] text-slate-500">{user.email}</p>
                      <span className="mt-2 inline-flex rounded-full bg-navy-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-navy-700">
                        {roleLabels[user.role]}
                      </span>
                    </div>
                    <Link
                      href="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2.5 text-[12px] font-medium text-navy-800 transition hover:bg-mist"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Lihat website publik
                    </Link>
                    <button
                      type="button"
                      onClick={() => signOut({ callbackUrl: "/admin/login" })}
                      className="flex w-full items-center gap-2 border-t border-navy-50 px-4 py-2.5 text-left text-[12px] font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Keluar dari dashboard
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
