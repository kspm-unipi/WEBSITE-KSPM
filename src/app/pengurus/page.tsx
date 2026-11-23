import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Users } from "lucide-react";
import type { Leader } from "@content/types";
import { PageHero } from "@/components/ui/PageHero";
import { BannerSlot } from "@/components/banners/BannerSlot";
import { LeadershipExplorer } from "@/components/leadership/LeadershipExplorer";
import { PeriodPagination } from "@/components/leadership/PeriodPagination";
import { PageCta } from "@/components/ui/PageCta";
import { Reveal } from "@/components/ui/Reveal";
import {
  getLeadershipPage,
  getLeadershipPeriodSummaries,
  getLeaders,
  getPageSeo,
  type LeadershipPeriodSummary,
} from "@/lib/cms";
import { siteSettings } from "@/lib/cms/public";
import { applyLeadershipTokens } from "@/lib/leadership-text";

interface LeadershipPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

interface PeriodPage {
  period: LeadershipPeriodSummary;
  leaders: Leader[];
}

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

/** Tahun akhir label periode, dipakai untuk mengurutkan periode terbaru dulu. */
function periodEndYear(label: string): number {
  const years = label.match(/(?:19|20)\d{2}/g);
  if (!years || years.length === 0) return Number.NEGATIVE_INFINITY;
  return Number(years[years.length - 1]);
}

/**
 * Urutan bawaan: periode terbaru otomatis di halaman pertama. Admin tetap bisa
 * menyematkan periode tertentu lewat "Periode yang tampil pertama".
 */
function orderPeriods(
  periods: LeadershipPeriodSummary[],
  preferred: string,
): LeadershipPeriodSummary[] {
  const ordered = [...periods].sort((a, b) => {
    /* Periode aktif selalu jadi halaman pertama; sisanya arsip terbaru dulu. */
    if (a.active !== b.active) return a.active ? -1 : 1;
    const byYear = periodEndYear(b.label) - periodEndYear(a.label);
    if (Number.isFinite(byYear) && byYear !== 0) return byYear;
    return b.label.localeCompare(a.label, "id", { numeric: true });
  });

  const label = preferred.trim();
  if (label) {
    const index = ordered.findIndex((period) => period.label === label);
    if (index > 0) ordered.unshift(ordered.splice(index, 1)[0]);
  }

  return ordered;
}

/**
 * Satu halaman = satu periode. Seluruh pengurus periode tersebut ditampilkan
 * tanpa batas jumlah, dan periode berbeda tidak pernah dicampur.
 */
function buildPages(
  periods: LeadershipPeriodSummary[],
  leaders: Leader[],
): PeriodPage[] {
  const sorted = [...leaders].sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name, "id"),
  );

  return periods.map((period) => ({
    period,
    leaders: sorted.filter((leader) => leader.period === period.label),
  }));
}

export async function generateMetadata(): Promise<Metadata> {
  const [content, pageSeo, periods] = await Promise.all([
    getLeadershipPage(),
    getPageSeo("pengurus"),
    getLeadershipPeriodSummaries(),
  ]);
  const primary = orderPeriods(periods, content.defaultPeriod ?? "")[0];
  const description = applyLeadershipTokens(
    pageSeo?.description ?? content.intro.description,
    primary?.label ?? "",
    primary?.leaderCount ?? 0,
  );

  return {
    title: pageSeo?.title ? { absolute: pageSeo.title } : "Pengurus",
    description,
    alternates: { canonical: "/pengurus" },
    ...(pageSeo?.noIndex ? { robots: { index: false, follow: false } } : {}),
    ...(pageSeo?.image ? { openGraph: { images: [{ url: pageSeo.image }] } } : {}),
  };
}

export default async function LeadershipPage({ searchParams }: LeadershipPageProps) {
  const [leaders, summaries, leadershipPage, settings, params] =
    await Promise.all([
      getLeaders(),
      getLeadershipPeriodSummaries(),
      getLeadershipPage(),
      siteSettings(),
      searchParams,
    ]);

  const orderedPeriods = orderPeriods(
    summaries,
    leadershipPage.defaultPeriod ?? "",
  );

  let pages = buildPages(orderedPeriods, leaders);
  if (pages.length === 0) {
    pages = [
      {
        period: {
          label: settings.period || "—",
          order: 0,
          active: true,
          leaderCount: 0,
        },
        leaders: [],
      },
    ];
  }

  const requested = Number.parseInt(firstValue(params.halaman) || "1", 10);
  const pageNumber = Math.min(
    Math.max(Number.isFinite(requested) ? requested : 1, 1),
    pages.length,
  );
  const current = pages[pageNumber - 1];
  const viewed = current.period;
  const total = viewed.leaderCount;

  const intro = {
    ...leadershipPage.intro,
    title: applyLeadershipTokens(leadershipPage.intro.title, viewed.label, total),
    description: applyLeadershipTokens(
      leadershipPage.intro.description,
      viewed.label,
      total,
    ),
  };
  const badge = applyLeadershipTokens(
    leadershipPage.periodBadge || leadershipPage.periodNote,
    viewed.label,
    total,
  );
  const caption = applyLeadershipTokens(
    leadershipPage.periodCaption || "Menampilkan {jumlah} pengurus periode {periode}.",
    viewed.label,
    total,
  );
  return (
    <>
      <PageHero intro={intro}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[11.5px] font-semibold text-white/75 backdrop-blur">
            <CalendarDays className="h-3.5 w-3.5 text-gold-400" />
            {badge}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/10 px-4 py-2 text-[11.5px] font-semibold text-gold-300">
            <Users className="h-3.5 w-3.5" />
            {total} pengurus aktif
          </span>
        </div>
      </PageHero>
      <BannerSlot placement="page" pageSlug="pengurus" />

      <section id="daftar-pengurus" className="bg-white py-16 sm:py-20">
        <div className="container-x">
          <Reveal>
            <LeadershipExplorer
              leaders={current.leaders}
              period={viewed.label}
              active={viewed.active}
              caption={caption}
              labels={settings.labels}
            />
          </Reveal>

          <PeriodPagination
            current={pageNumber}
            total={pages.length}
            labels={pages.map((page) => page.period.label)}
          />

          <Reveal className="mt-12">
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-navy-100 bg-mist p-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-navy-950">
                  Ingin menjadi bagian dari kepengurusan berikutnya?
                </p>
                <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-slate-500">
                  {leadershipPage.joinNote}
                </p>
              </div>
              <Link
                href="/kegiatan/open-recruitment-kspm-unipi-2026"
                className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-navy-950 px-5 py-2.5 text-[12.5px] font-semibold text-white transition hover:bg-navy-900"
              >
                Lihat open recruitment
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>

        </div>
      </section>

      <PageCta />
    </>
  );
}
