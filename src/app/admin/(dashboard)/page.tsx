import Link from "next/link";
import type { Metadata } from "next";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  FilePlus2,
  FileText,
  Hash,
  Images,
  LayoutGrid,
  MessageSquareQuote,
  ShieldAlert,
  Tags,
  Upload,
  UserRoundCog,
  UsersRound,
  BriefcaseBusiness,
} from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getDashboardData, type DashboardData } from "@/lib/cms/dashboard";
import { StatCard } from "@/components/admin/StatCard";
import { BarList, ColumnChart, Sparkline } from "@/components/admin/charts";
import { roleLabels } from "@/lib/auth/permissions";
import { actionLabels, entityLabels } from "@/lib/admin/activity-labels";

export const metadata: Metadata = {
  title: "Ringkasan",
};

export const dynamic = "force-dynamic";

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);

  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.round(hours / 24);
  if (days < 30) return `${days} hari lalu`;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

function todayLabel() {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function Card({
  title,
  description,
  children,
  href,
  actionLabel,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  href?: string;
  actionLabel?: string;
}) {
  return (
    <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[13.5px] font-bold tracking-[-0.01em] text-navy-950">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              {description}
            </p>
          ) : null}
        </div>
        {href ? (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-royal-700 transition hover:text-royal-800"
          >
            {actionLabel ?? "Lihat"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await requirePermission("dashboard.view");
  const { denied } = await searchParams;

  let data: DashboardData | null = null;
  let loadError = "";

  try {
    data = await getDashboardData();
  } catch {
    loadError =
      "Data dashboard belum dapat dimuat. Periksa koneksi MongoDB Atlas lalu muat ulang halaman ini.";
  }

  const quickActions = [
    { label: "Tulis artikel", href: "/admin/artikel/baru", permission: "content.create" as const, icon: FilePlus2 },
    { label: "Tambah kegiatan", href: "/admin/kegiatan/baru", permission: "content.create" as const, icon: CalendarPlus },
    { label: "Unggah media", href: "/admin/media", permission: "media.upload" as const, icon: Upload },
    { label: "Kelola halaman", href: "/admin/halaman", permission: "pages.manage" as const, icon: LayoutGrid },
    { label: "Pengaturan situs", href: "/admin/pengaturan", permission: "settings.manage" as const, icon: UserRoundCog },
  ].filter((action) => can(user.role, action.permission));

  const workflow = data?.workflow ?? { draft: 0, review: 0, published: 0, archived: 0 };
  const workflowTotal =
    workflow.draft + workflow.review + workflow.published + workflow.archived;

  return (
    <div className="space-y-6">
      {denied === "1" ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-gold-300 bg-gold-50 px-4 py-3 text-[12px] text-navy-900"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
          <p>
            Anda tidak memiliki izin untuk membuka halaman tersebut. Role Anda saat ini:{" "}
            <strong>{roleLabels[user.role]}</strong>. Hubungi Super Admin bila akses
            tambahan diperlukan.
          </p>
        </div>
      ) : null}

      {loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-800"
        >
          {loadError}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
            Dashboard
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
            Selamat datang, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-[12px] text-slate-500">
            {todayLabel()} · Ringkasan konten dan aktivitas KSPM UNIPI.
          </p>
        </div>

        {quickActions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {quickActions.slice(0, 3).map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-3.5 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-royal-600"
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {action.label}
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total artikel"
          value={data?.counts.articles ?? 0}
          hint={`${workflow.published} konten terbit di semua modul`}
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          href="/admin/artikel"
        />
        <StatCard
          label="Kegiatan"
          value={data?.counts.events ?? 0}
          hint="Agenda & dokumentasi kegiatan"
          icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
          href="/admin/kegiatan"
        />
        <StatCard
          label="Program kerja"
          value={data?.counts.programs ?? 0}
          hint="Program yang dikelola pengurus"
          icon={<BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />}
          href="/admin/program-kerja"
        />
        <StatCard
          label="Pengurus"
          value={data?.counts.leaders ?? 0}
          hint="Struktur kepengurusan aktif"
          icon={<UsersRound className="h-5 w-5" aria-hidden="true" />}
          href="/admin/pengurus"
        />
        <StatCard
          label="Album galeri"
          value={data?.counts.galleries ?? 0}
          hint="Dokumentasi visual organisasi"
          icon={<Images className="h-5 w-5" aria-hidden="true" />}
          href="/admin/galeri"
        />
        <StatCard
          label="Testimoni"
          value={data?.counts.testimonials ?? 0}
          hint="Suara anggota & mitra"
          icon={<MessageSquareQuote className="h-5 w-5" aria-hidden="true" />}
          href="/admin/testimoni"
        />
        <StatCard
          label="Media"
          value={data?.counts.media ?? 0}
          hint="Aset gambar terkelola di Cloudinary"
          icon={<Images className="h-5 w-5" aria-hidden="true" />}
          href="/admin/media"
        />
        <StatCard
          label="Kategori"
          value={data?.counts.categories ?? 0}
          hint="Klasifikasi artikel di situs publik"
          icon={<Hash className="h-5 w-5" aria-hidden="true" />}
          href="/admin/kategori"
        />
        <StatCard
          label="Tag"
          value={data?.counts.tags ?? 0}
          hint="Label topik untuk filter artikel"
          icon={<Tags className="h-5 w-5" aria-hidden="true" />}
          href="/admin/tag"
        />
        <StatCard
          label="Admin aktif"
          value={data?.counts.admins ?? 0}
          hint="Akun dengan akses dashboard"
          icon={<UserRoundCog className="h-5 w-5" aria-hidden="true" />}
          href={can(user.role, "users.manage") ? "/admin/pengguna" : undefined}
        />
      </div>

      <section className="rounded-2xl border border-navy-100 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[13.5px] font-bold tracking-[-0.01em] text-navy-950">
              Alur publikasi konten
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              {workflowTotal > 0
                ? `${workflowTotal.toLocaleString("id-ID")} konten di seluruh modul, tersebar di 4 status workflow.`
                : "Belum ada konten di database. Konten baru akan muncul di sini setelah dibuat."}
            </p>
          </div>
          {can(user.role, "content.review") ? (
            <Link
              href="/admin/artikel?status=review"
              className="inline-flex items-center gap-2 rounded-lg border border-navy-200 px-3.5 py-2 text-[11.5px] font-semibold text-navy-900 transition hover:border-royal-300 hover:text-royal-700"
            >
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              Tinjau antrian review
            </Link>
          ) : null}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { key: "draft", label: "Draft", value: workflow.draft, tone: "border-slate-200 bg-slate-50 text-slate-600" },
            { key: "review", label: "Menunggu review", value: workflow.review, tone: "border-gold-200 bg-gold-50 text-gold-800" },
            { key: "published", label: "Terbit", value: workflow.published, tone: "border-emerald-200 bg-emerald-50 text-emerald-700" },
            { key: "archived", label: "Arsip", value: workflow.archived, tone: "border-navy-100 bg-navy-50 text-navy-600" },
          ].map((item) => (
            <div key={item.key} className={`rounded-xl border px-4 py-3.5 ${item.tone}`}>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em]">
                {item.key === "published" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : item.key === "review" ? (
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {item.label}
              </p>
              <p className="mt-1.5 font-display text-2xl font-semibold leading-none">
                {item.value.toLocaleString("id-ID")}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card
          title="Artikel per bulan"
          description="Jumlah artikel baru dalam 6 bulan terakhir."
          href="/admin/artikel"
          actionLabel="Kelola artikel"
        >
          <ColumnChart data={data?.articlesByMonth ?? []} />
        </Card>

        <Card
          title="Aktivitas admin"
          description="Jumlah aktivitas tercatat per hari selama 14 hari terakhir."
          href={can(user.role, "activity.read") ? "/admin/aktivitas" : undefined}
          actionLabel="Semua aktivitas"
        >
          {data && data.activityByDay.some((point) => point.value > 0) ? (
            <Sparkline data={data.activityByDay} label="Aktivitas admin 14 hari terakhir" />
          ) : (
            <p className="py-10 text-center text-[12px] text-slate-500">
              Belum ada aktivitas tercatat. Setiap aksi admin akan muncul otomatis di sini.
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card
          title="Distribusi konten"
          description="Sebaran jumlah konten di setiap modul CMS."
        >
          <BarList
            items={data?.distribution ?? []}
            emptyText="Belum ada konten. Mulai dengan menulis artikel atau menambahkan kegiatan."
          />
        </Card>

        <Card
          title="Admin paling aktif"
          description="Berdasarkan jumlah aktivitas dalam 30 hari terakhir."
        >
          <BarList
            items={(data?.topActors ?? []).map((actor) => ({
              label: actor.name,
              value: actor.count,
            }))}
            emptyText="Belum ada aktivitas admin dalam 30 hari terakhir."
            tone="gold"
          />
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card
          title="Menunggu review"
          description="Konten dari seluruh modul yang menunggu persetujuan Admin."
          href={can(user.role, "content.review") ? "/admin/artikel?status=review" : undefined}
          actionLabel="Buka antrian"
        >
          {data && data.pendingReview.items.length > 0 ? (
            <ul className="divide-y divide-navy-50">
              {data.pendingReview.items.map((item) => (
                <li key={`${item.type}-${item.title}-${item.updatedAt}`}>
                  <Link
                    href={item.href}
                    className="flex items-start justify-between gap-4 py-3 transition hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <span className="inline-flex rounded-md bg-gold-50 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-gold-800">
                        {item.type}
                      </span>
                      <p className="mt-1.5 truncate text-[12.5px] font-semibold text-navy-950">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-slate-500">
                        Diperbarui {relativeTime(item.updatedAt)}
                      </p>
                    </div>
                    <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" aria-hidden="true" />
              <p className="mt-2 text-[12px] font-semibold text-navy-900">
                Tidak ada konten menunggu review
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Konten yang dikirim Editor untuk review akan tampil di sini.
              </p>
            </div>
          )}
        </Card>

        <Card
          title="Aktivitas terbaru"
          description="Jejak audit aksi admin di dashboard."
          href={can(user.role, "activity.read") ? "/admin/aktivitas" : undefined}
          actionLabel="Log lengkap"
        >
          {data && data.recentActivity.length > 0 ? (
            <ul className="space-y-3.5">
              {data.recentActivity.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy-50 text-royal-700">
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] leading-snug text-navy-900">
                      <strong className="font-semibold">{entry.actorName}</strong>{" "}
                      {actionLabels[entry.action] ?? entry.action}{" "}
                      {entityLabels[entry.entityType] ?? entry.entityType}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                      {entry.description || "—"} · {relativeTime(entry.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-center text-[12px] text-slate-500">
              Belum ada aktivitas. Log akan terisi otomatis saat admin mulai bekerja.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
