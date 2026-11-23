import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Lightbulb,
  MessageCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import type {
  AboutContent,
  Article,
  EventItem,
  GalleryAlbum,
  Leader,
  Program,
  SectionIntro,
  SiteSettings,
  Testimonial,
} from "@content/types";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { ProgramCard } from "@/components/cards/ProgramCard";
import { LeaderCard } from "@/components/cards/LeaderCard";
import { EventCard } from "@/components/cards/EventCard";
import { ArticleCard } from "@/components/cards/ArticleCard";
import { GalleryExplorer } from "@/components/gallery/GalleryExplorer";
import { TestimonialSlider } from "@/components/testimonials/TestimonialSlider";
import { HighlightedText } from "@/components/ui/HighlightedText";
import { buttonClass } from "@/components/ui/buttonStyles";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { ResolvedLeadershipHome } from "@/lib/leadership-home";
import { cn } from "@/lib/cn";
import {
  defaultSectionDesign,
  mediaOrderClass,
  mediaSizeClass,
  mediaVisibleClass,
  sectionDesignClassName,
  sectionDesignStyle,
  type SectionDesign,
} from "@/lib/section-design";

const valueIcons = {
  integrity: ShieldCheck,
  innovation: Lightbulb,
  collaboration: Users,
  professionalism: BriefcaseBusiness,
} as const;

function resolved(design?: SectionDesign): SectionDesign {
  return design ?? defaultSectionDesign;
}

export function AboutBlock({
  intro,
  about,
  settings,
  design,
}: {
  intro: SectionIntro;
  about: AboutContent;
  settings: SiteSettings;
  design?: SectionDesign;
}) {
  const d = resolved(design);

  return (
    <section
      className={cn("bg-white py-20 sm:py-24 lg:py-28", sectionDesignClassName(d))}
      style={sectionDesignStyle(d)}
    >
      <div className="container-x grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
        <Reveal
          className={cn(
            "relative",
            mediaOrderClass(d),
            mediaSizeClass(d),
            mediaVisibleClass(d),
          )}
          data-section-media
        >
          <div className="section-media-frame relative overflow-hidden rounded-[2rem] border border-navy-100 bg-navy-100 shadow-soft">
            <div className="relative aspect-[4/3.4]">
              <Image
                src={about.image}
                alt={about.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/45 via-transparent to-transparent" />
            </div>
            <span className="absolute bottom-4 left-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-semibold text-navy-900 backdrop-blur">
              {about.imageCaption}
            </span>
          </div>

          {d.floatingCards ? (
            <>
              <div className="absolute -bottom-8 right-4 w-[180px] rounded-2xl bg-navy-950 p-5 text-white shadow-2xl sm:-right-6 sm:w-[200px]">
                <p className="font-display text-4xl font-semibold">
                  {settings.stats[0]?.value}
                  <span className="text-gold-400">{settings.stats[0]?.suffix}</span>
                </p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">
                  {settings.stats[0]?.label}
                </p>
                <div className="mt-4 h-px bg-white/10" />
                <p className="mt-3 text-[11px] text-white/55">
                  Mahasiswa dari berbagai program studi.
                </p>
              </div>

              <div className="absolute -left-3 top-6 flex items-center gap-2 rounded-xl bg-gold-400 px-3.5 py-2.5 text-[11px] font-bold text-navy-950 shadow-xl sm:-left-5">
                <ShieldCheck className="h-4 w-4" />
                Terbuka untuk semua jurusan
              </div>
            </>
          ) : null}
        </Reveal>

        <div>
          <Reveal>
            <SectionHeading intro={intro} align={d.align === "center" ? "center" : "left"} />
          </Reveal>

          <Reveal delay={80}>
            <div className="mt-6 space-y-4 text-[14.5px] leading-relaxed text-slate-600">
              <p>{about.paragraphs[0]}</p>
              <p>{about.paragraphs[1]}</p>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {about.values.map((value) => {
                const Icon = valueIcons[value.icon];
                return (
                  <div
                    key={value.title}
                    className="flex items-start gap-3 rounded-2xl border border-navy-100/70 bg-mist/60 p-4"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy-950 text-gold-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-navy-950">{value.title}</p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                        {value.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href="/tentang"
              className="group mt-8 inline-flex items-center gap-2 text-sm font-bold text-royal-700 transition hover:text-royal-800"
            >
              Selengkapnya tentang kami
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function ProgramsBlock({
  intro,
  programs,
  labels,
  design,
}: {
  intro: SectionIntro;
  programs: Program[];
  labels: SiteSettings["labels"];
  design?: SectionDesign;
}) {
  const d = resolved(design);

  return (
    <section
      className={cn("bg-mist py-20 sm:py-24 lg:py-28", sectionDesignClassName(d))}
      style={sectionDesignStyle(d)}
    >
      <div className="container-x">
        <Reveal>
          <SectionHeading
            intro={intro}
            align={d.align === "center" ? "center" : "left"}
            action={{ label: labels.viewAll, href: "/program-kerja" }}
          />
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {programs.map((program, index) => (
            <Reveal key={program.id} delay={index * 90}>
              <ProgramCard program={program} labels={labels} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LeadershipBlock({
  intro,
  config,
  leaders,
  period,
  organization,
  labels,
  design,
}: {
  intro: SectionIntro;
  config: ResolvedLeadershipHome;
  leaders: Leader[];
  period: { label: string; active: boolean } | null;
  organization?: string;
  labels: SiteSettings["labels"];
  design?: SectionDesign;
}) {
  const d = resolved(design);
  const eyebrow = /^kepengurusan$/i.test(intro.eyebrow.trim()) && organization
    ? `KEPENGURUSAN ${organization.toUpperCase()}`
    : intro.eyebrow;
  const preview = leaders.slice(0, config.previewCount);
  const badge = period
    ? period.active
      ? config.badgeLabel
      : "PERIODE ARSIP"
    : "";

  return (
    <section
      className={cn("bg-white py-20 sm:py-24 lg:py-28", sectionDesignClassName(d))}
      style={sectionDesignStyle(d)}
    >
      <div className="container-x">
        <Reveal>
          <SectionHeading
            intro={{ ...intro, eyebrow }}
            subtitle={config.subtitle}
            align={d.align === "center" ? "center" : "left"}
            action={
              config.buttonHref
                ? { label: config.buttonLabel || labels.viewAll, href: config.buttonHref }
                : undefined
            }
            meta={
              period ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em]",
                      period.active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        period.active ? "bg-emerald-500" : "bg-slate-400",
                      )}
                      aria-hidden="true"
                    />
                    {badge}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-navy-100 bg-mist px-3 py-1 text-[11px] font-semibold text-navy-800">
                    <CalendarDays className="h-3.5 w-3.5 text-royal-600" aria-hidden="true" />
                    {period.label}
                  </span>
                </div>
              ) : undefined
            }
          />
        </Reveal>

        {preview.length === 0 ? (
          <Reveal>
            <div className="mt-10 rounded-2xl border border-dashed border-navy-200 bg-mist/60 px-6 py-12 text-center">
              <p className="text-[14px] font-semibold text-navy-900">
                Pengurus periode {period?.label ?? "aktif"} belum ditambahkan.
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-slate-500">
                Data pengurus akan tampil otomatis di sini setelah ditambahkan melalui
                dashboard admin.
              </p>
            </div>
          </Reveal>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {preview.map((leader, index) => (
              <Reveal key={leader.id} delay={index * 80}>
                <LeaderCard leader={leader} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function EventsBlock({
  intro,
  upcoming,
  pastEventCount,
  labels,
  fallbackPhone,
  design,
}: {
  intro: SectionIntro;
  upcoming: EventItem[];
  pastEventCount: number;
  labels: SiteSettings["labels"];
  fallbackPhone?: string;
  design?: SectionDesign;
}) {
  const d = resolved(design);

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-navy-950 py-20 sm:py-24 lg:py-28",
        sectionDesignClassName(d),
      )}
      style={sectionDesignStyle(d)}
    >
      <div className="absolute inset-0 bg-grid opacity-35" aria-hidden="true" />
      <div
        className="absolute -right-24 top-10 h-96 w-96 rounded-full bg-royal-600/20 blur-[130px]"
        aria-hidden="true"
      />
      <div className="container-x relative">
        <Reveal>
          <SectionHeading
            intro={intro}
            tone="dark"
            align={d.align === "center" ? "center" : "left"}
            action={{ label: "Semua kegiatan", href: "/kegiatan" }}
          />
        </Reveal>

        {upcoming.length > 0 ? (
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {upcoming.map((event, index) => (
              <Reveal key={event.id} delay={index * 100}>
                <EventCard event={event} labels={labels} fallbackPhone={fallbackPhone} />
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-sm text-white/60">
            {labels.noResults}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4">
          <p className="text-[12.5px] text-white/55">
            Sudah {pastEventCount} kegiatan terdokumentasi di galeri KSPM UNIPI.
          </p>
          <Link
            href="/galeri"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-gold-300 transition hover:text-gold-200"
          >
            Lihat dokumentasi
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function GalleryBlock({
  intro,
  albums,
  labels,
  design,
}: {
  intro: SectionIntro;
  albums: GalleryAlbum[];
  labels: SiteSettings["labels"];
  design?: SectionDesign;
}) {
  const d = resolved(design);

  return (
    <section
      className={cn("bg-white py-20 sm:py-24 lg:py-28", sectionDesignClassName(d))}
      style={sectionDesignStyle(d)}
    >
      <div className="container-x">
        <Reveal>
          <SectionHeading
            intro={intro}
            align={d.align === "center" ? "center" : "left"}
            action={{ label: "Buka galeri lengkap", href: "/galeri" }}
          />
        </Reveal>
        <Reveal className="mt-9" delay={80}>
          <GalleryExplorer
            albums={albums}
            limit={5}
            showFilters={false}
            labels={labels}
          />
        </Reveal>
      </div>
    </section>
  );
}

export function ArticlesBlock({
  intro,
  articles,
  labels,
  design,
}: {
  intro: SectionIntro;
  articles: Article[];
  labels: SiteSettings["labels"];
  design?: SectionDesign;
}) {
  const d = resolved(design);

  return (
    <section
      className={cn("bg-mist py-20 sm:py-24 lg:py-28", sectionDesignClassName(d))}
      style={sectionDesignStyle(d)}
    >
      <div className="container-x">
        <Reveal>
          <SectionHeading
            intro={intro}
            align={d.align === "center" ? "center" : "left"}
            action={{ label: labels.viewAll, href: "/artikel" }}
          />
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, index) => (
            <Reveal key={article.id} delay={index * 90}>
              <ArticleCard article={article} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TestimonialsBlock({
  intro,
  items,
  design,
}: {
  intro: SectionIntro;
  items: Testimonial[];
  design?: SectionDesign;
}) {
  const d = resolved(design);

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-royal-950 py-20 sm:py-24",
        sectionDesignClassName(d),
      )}
      style={sectionDesignStyle(d)}
    >
      <div className="absolute inset-0 bg-grid opacity-30" aria-hidden="true" />
      <div
        className="absolute -left-20 top-1/3 h-80 w-80 rounded-full bg-gold-500/10 blur-[110px]"
        aria-hidden="true"
      />
      <div className="container-x relative grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
        <Reveal>
          <SectionHeading
            intro={intro}
            tone="dark"
            align={d.align === "center" ? "center" : "left"}
          />
        </Reveal>
        <Reveal delay={100}>
          <TestimonialSlider items={items} />
        </Reveal>
      </div>
    </section>
  );
}

export function CtaBlock({
  cta,
  labels,
  whatsapp,
  className,
  design,
  action,
}: {
  cta: SiteSettings["cta"];
  labels: SiteSettings["labels"];
  whatsapp: string;
  className?: string;
  design?: SectionDesign;
  action?: { label: string; href: string };
}) {
  const waUrl = buildWhatsAppUrl(whatsapp, cta.whatsappMessage);
  const d = resolved(design);

  return (
    <section
      className={cn(className ?? "bg-white py-16 sm:py-20", sectionDesignClassName(d))}
      style={sectionDesignStyle(d)}
    >
      <div className="container-x">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-navy-950 px-6 py-12 sm:px-12 sm:py-14 lg:px-16">
            <div className="absolute inset-0 bg-grid opacity-40" aria-hidden="true" />
            <div
              className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-royal-600/30 blur-[100px]"
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-gold-500/10 blur-[90px]"
              aria-hidden="true"
            />

            <div className="relative flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="eyebrow-light">
                  <span className="eyebrow-line" aria-hidden="true" />
                  {cta.eyebrow}
                </p>
                <h2 className="mt-4 text-balance font-display text-3xl font-semibold leading-[1.15] tracking-[-0.02em] text-white sm:text-4xl">
                  <HighlightedText text={cta.title} highlight={cta.highlight} tone="dark" />
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60">
                  {cta.description}
                </p>
              </div>

              <div className={cn("flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row", "section-actions")}>
                <Link
                  href={action?.href ?? "/bergabung"}
                  className={buttonClass("primary", "lg")}
                >
                  {action?.label ?? labels.joinCta}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonClass("outline", "lg"))}
                >
                  <MessageCircle className="h-4 w-4" />
                  Tanya via WhatsApp
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
