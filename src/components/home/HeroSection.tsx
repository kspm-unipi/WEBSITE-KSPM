import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Sparkles, TrendingUp } from "lucide-react";
import type { Stat } from "@content/types";
import { HighlightedText } from "@/components/ui/HighlightedText";
import { StatCounter } from "@/components/ui/StatCounter";
import { buttonClass } from "@/components/ui/buttonStyles";
import { cn } from "@/lib/cn";
import {
  defaultSectionDesign,
  floatingCardPositionClasses,
  heroGridClass,
  mediaOrderClass,
  mediaSizeClass,
  mediaVisibleClass,
  sectionDesignClassName,
  sectionDesignStyle,
  type SectionDesign,
} from "@/lib/section-design";
import {
  parsePortfolioRows,
  parseStatRows,
  type PortfolioRow,
  type ResolvedHeroContent,
} from "@/lib/hero-content";

const defaultPortfolioRows: PortfolioRow[] = [
  { ticker: "BBCA", value: "+2,4%" },
  { ticker: "IHSG", value: "+0,8%" },
  { ticker: "TLKM", value: "+1,3%" },
];

const backgroundPositionClass = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
} as const;

interface HeroSectionProps {
  content: ResolvedHeroContent;
  organizationName: string;
  period: string;
  tagline: string;
  stats: Stat[];
  design?: SectionDesign;
}

export function HeroSection({
  content,
  organizationName,
  period,
  tagline,
  stats,
  design,
}: HeroSectionProps) {
  const d = design ?? defaultSectionDesign;
  const mediaSize = mediaSizeClass(d);
  const usesDefaultBackdrop = d.background.type === "default";
  const badgeJustify = d.badgePosition === "top-right" ? "justify-end" : "justify-start";

  const visible = (value: boolean | undefined) => value !== false;
  const showEyebrow = visible(content.showEyebrow);
  const showBadge = visible(content.showBadge);
  const showBadgeDot = visible(content.showBadgeDot);
  const showPrimary = visible(content.showPrimaryCta);
  const showSecondary = visible(content.showSecondaryCta);
  const showStats = visible(content.showStats);
  const showGrid = visible(content.showGrid);
  const showGlows = visible(content.showGlows);
  const showMediaLabel = visible(content.showMediaLabel);
  const showMediaIcon = visible(content.showMediaIcon);

  const heroStats =
    content.stats && content.stats.length > 0 ? parseStatRows(content.stats) : stats;
  const portfolioRows =
    content.portfolioRows && content.portfolioRows.length > 0
      ? parsePortfolioRows(content.portfolioRows)
      : defaultPortfolioRows;

  const organizationLabel = content.label || organizationName;
  const badgeText = content.badgeText || `Periode ${period}`;
  const portfolioLabel = content.portfolioLabel || "Simulasi Portofolio";
  const workshopEyebrow = content.workshopEyebrow || "Kelas & Workshop";
  const workshopTitle = content.workshopTitle || "Rutin tiap semester";
  const yearBadgeText = content.yearBadgeText || "Sejak 2025";
  const mediaLabel = content.mediaLabel || organizationName;
  const mediaTitle = content.mediaTitle || tagline;
  const backgroundOverlay = Math.min(90, Math.max(0, content.backgroundOverlay ?? 0)) / 100;
  const imageOverlay = Math.min(90, Math.max(0, content.imageOverlay ?? 0)) / 100;

  const showPortfolio = d.floatingCards && visible(content.showPortfolioCard);
  const showWorkshop = d.floatingCards && visible(content.showWorkshopCard);
  const showYearBadge = d.floatingCards && visible(content.showYearBadge);

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-navy-950 pb-16 pt-28 sm:pb-20 sm:pt-32 lg:min-h-[820px] lg:pt-36",
        sectionDesignClassName(d),
      )}
      style={sectionDesignStyle(d)}
    >
      {usesDefaultBackdrop ? (
        <>
          <Image
            src={content.background}
            alt=""
            fill
            priority
            sizes="100vw"
            className={cn(
              "object-cover opacity-30",
              backgroundPositionClass[content.backgroundPosition ?? "center"],
            )}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-950/92 to-navy-950/75" />
          {backgroundOverlay > 0 ? (
            <div
              className="absolute inset-0 bg-navy-950"
              style={{ opacity: backgroundOverlay }}
              aria-hidden="true"
            />
          ) : null}
        </>
      ) : null}
      {showGrid ? <div className="absolute inset-0 bg-grid opacity-50" aria-hidden="true" /> : null}
      {showGlows ? (
        <>
          <div
            className="absolute right-[8%] top-24 h-[420px] w-[420px] rounded-full bg-royal-600/25 blur-[130px]"
            aria-hidden="true"
          />
          <div
            className="absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-gold-500/10 blur-[110px]"
            aria-hidden="true"
          />
        </>
      ) : null}

      <div className={cn("container-x relative grid items-center gap-14 lg:gap-10", heroGridClass(d))}>
        <div>
          {showEyebrow || showBadge ? (
            <div className={cn("flex flex-wrap items-center gap-2.5", badgeJustify)}>
              {showEyebrow ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75 backdrop-blur">
                  {showBadgeDot ? (
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-400 opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-400" />
                    </span>
                  ) : null}
                  {content.eyebrow}
                </span>
              ) : null}
              {showBadge ? (
                <span className="rounded-full border border-gold-400/25 bg-gold-400/10 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-gold-300">
                  {badgeText}
                </span>
              ) : null}
            </div>
          ) : null}

          {visible(content.showTitle) ? (
            <h1 className="mt-7 text-balance font-display text-[38px] font-semibold leading-[1.04] tracking-[-0.03em] text-white sm:text-[52px] lg:text-[60px]">
              <HighlightedText
                text={content.title}
                highlight={content.highlight}
                tone="dark"
              />
            </h1>
          ) : null}

          {visible(content.showDescription) ? (
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/60 sm:text-base">
              {content.description}
            </p>
          ) : null}

          {(showPrimary && content.primaryCta.label) ||
          (showSecondary && content.secondaryCta.label) ? (
            <div className={cn("mt-8 flex flex-col gap-3 sm:flex-row", "section-actions")}>
              {showPrimary && content.primaryCta.label ? (
                <Link href={content.primaryCta.href} className={buttonClass("primary", "lg")}>
                  {content.primaryCta.label}
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              ) : null}
              {showSecondary && content.secondaryCta.label ? (
                <Link href={content.secondaryCta.href} className={buttonClass("outline", "lg")}>
                  {content.secondaryCta.label}
                </Link>
              ) : null}
            </div>
          ) : null}

          {showStats && heroStats.length > 0 ? (
            <div
              className={cn(
                "mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-8",
                d.align === "center" && "mx-auto",
              )}
            >
              {heroStats.slice(0, 3).map((stat) => (
                <StatCounter
                  key={stat.label}
                  value={stat.value}
                  suffix={stat.suffix}
                  label={stat.label}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            "relative mx-auto w-full",
            mediaSize || "max-w-md lg:max-w-none",
            mediaOrderClass(d),
            mediaVisibleClass(d),
          )}
          data-section-media
        >
          <div
            className="absolute -inset-4 rounded-[2.4rem] border border-white/[0.06]"
            aria-hidden="true"
          />
          <div className="section-media-frame relative overflow-hidden rounded-[2rem] border border-white/10 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9)]">
            <div className="relative aspect-[4/4.6] sm:aspect-[4/4.2]">
              <Image
                src={content.image}
                alt={content.imageAlt}
                fill
                priority
                sizes="(max-width: 1024px) 90vw, 480px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/10 to-transparent" />
              {imageOverlay > 0 ? (
                <div
                  className="absolute inset-0 bg-navy-950"
                  style={{ opacity: imageOverlay }}
                  aria-hidden="true"
                />
              ) : null}

              {showMediaLabel || showMediaIcon ? (
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
                  {showMediaLabel ? (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300">
                        {mediaLabel}
                      </p>
                      {mediaTitle ? (
                        <p className="mt-1 font-display text-lg font-semibold text-white">
                          {mediaTitle}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <span />
                  )}
                  {showMediaIcon ? (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold-400 text-navy-950">
                      <TrendingUp className="h-5 w-5" />
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {showPortfolio ? (
            <div
              className={cn(
                "w-[210px] rounded-2xl border border-white/60 bg-white/95 p-4 shadow-2xl backdrop-blur sm:w-[230px]",
                floatingCardPositionClasses(d, "portfolio"),
              )}
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  {portfolioLabel}
                </p>
                <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>
              <div className="mt-3 space-y-2.5">
                {portfolioRows.map((row) => (
                  <div key={row.ticker} className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-navy-900">{row.ticker}</span>
                    <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
              <svg viewBox="0 0 200 44" className="mt-3 h-10 w-full" fill="none" aria-hidden="true">
                <path
                  d="M2 38L26 30L48 33L70 22L92 26L114 16L136 20L158 9L198 3"
                  stroke="#D99A1B"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M2 38L26 30L48 33L70 22L92 26L114 16L136 20L158 9L198 3V44H2V38Z"
                  fill="url(#heroChart)"
                  opacity="0.35"
                />
                <defs>
                  <linearGradient
                    id="heroChart"
                    x1="100"
                    y1="3"
                    x2="100"
                    y2="44"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#EAB630" stopOpacity="0.5" />
                    <stop offset="1" stopColor="#EAB630" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          ) : null}

          {showWorkshop ? (
            <div
              className={cn(
                "flex items-center gap-3 rounded-2xl bg-gold-400 px-4 py-3 text-navy-950 shadow-2xl",
                floatingCardPositionClasses(d, "workshop"),
              )}
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-950/10">
                <CalendarDays className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] opacity-70">
                  {workshopEyebrow}
                </p>
                <p className="font-display text-sm font-bold">{workshopTitle}</p>
              </div>
            </div>
          ) : null}

          {showYearBadge ? (
            <div className="absolute -right-1 top-4 hidden items-center gap-2 rounded-full border border-white/15 bg-navy-900/80 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70 backdrop-blur sm:flex">
              <Sparkles className="h-3.5 w-3.5 text-gold-400" />
              {yearBadgeText}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
