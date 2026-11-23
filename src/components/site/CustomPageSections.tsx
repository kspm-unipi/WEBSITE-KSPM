import { Sparkles } from "lucide-react";
import type { PublicPageSection } from "@/lib/cms/pages";
import {
  getAboutContent,
  getActiveLeadershipShowcase,
  getEvents,
  getGalleryAlbums,
  getHomeSections,
  getPrograms,
  getPublishedArticles,
  getTestimonials,
  getUpcomingEvents,
} from "@/lib/cms";
import { siteSettings } from "@/lib/cms/public";
import { resolveHeroContent } from "@/lib/hero-content";
import { resolveLeadershipHome } from "@/lib/leadership-home";
import { HeroSection } from "@/components/home/HeroSection";
import {
  ctaContentSchema,
  sectionIntroSchema,
  tickerContentSchema,
} from "@/lib/validation/pages";
import { cn } from "@/lib/cn";
import {
  defaultSectionDesign,
  sectionDesignClassName,
  sectionDesignStyle,
  type SectionDesign,
} from "@/lib/section-design";
import {
  AboutBlock,
  ArticlesBlock,
  CtaBlock,
  EventsBlock,
  GalleryBlock,
  LeadershipBlock,
  ProgramsBlock,
  TestimonialsBlock,
} from "./HomeBlocks";

interface CustomPageSectionsProps {
  sections: PublicPageSection[];
}

export async function CustomPageSections({ sections }: CustomPageSectionsProps) {
  const [
    settings,
    home,
    about,
    programs,
    leadershipShowcase,
    events,
    upcomingEvents,
    albums,
    articles,
    testimonials,
  ] = await Promise.all([
    siteSettings(),
    getHomeSections(),
    getAboutContent(),
    getPrograms(),
    getActiveLeadershipShowcase(12),
    getEvents(),
    getUpcomingEvents(),
    getGalleryAlbums(),
    getPublishedArticles(),
    getTestimonials(),
  ]);

  const featuredPrograms = programs
    .filter((program) => program.visible)
    .sort((a, b) => a.order - b.order)
    .slice(0, 3);
  const upcoming = upcomingEvents.slice(0, 2);
  const latestArticles = articles.slice(0, 3);
  const pastEventCount = events.filter((event) => event.status === "completed").length;

  const introFallbacks = {
    about: home.about,
    programs: home.programs,
    leadership: home.leadership,
    events: home.events,
    gallery: home.gallery,
    articles: home.articles,
    testimonials: home.testimonials,
  };

  return (
    <>
      {sections.map((section, index) => {
        const introParsed = sectionIntroSchema.safeParse(section.content);
        const intro =
          introParsed.success && Object.keys(section.content ?? {}).length > 0
            ? introParsed.data
            : undefined;

        switch (section.type) {
          case "hero":
            return (
              <HeroSection
                key={section.id}
                content={resolveHeroContent(section.content, settings.hero)}
                organizationName={settings.organizationName}
                period={settings.period}
                tagline={settings.tagline}
                stats={settings.stats}
                design={section.design}
              />
            );
          case "ticker": {
            const parsed = tickerContentSchema.safeParse(section.content);
            if (!parsed.success) return null;
            return (
              <CustomTicker
                key={section.id}
                label={parsed.data.label}
                items={parsed.data.items}
                design={section.design}
              />
            );
          }
          case "about":
            return (
              <AboutBlock
                key={section.id}
                intro={intro ?? introFallbacks.about}
                about={about}
                settings={settings}
                design={section.design}
              />
            );
          case "programs":
            return (
              <ProgramsBlock
                key={section.id}
                intro={intro ?? introFallbacks.programs}
                programs={featuredPrograms}
                labels={settings.labels}
                design={section.design}
              />
            );
          case "leadership":
            return (
              <LeadershipBlock
                key={section.id}
                intro={intro ?? introFallbacks.leadership}
                config={resolveLeadershipHome(section.content, home.leadership)}
                leaders={leadershipShowcase?.leaders ?? []}
                period={leadershipShowcase?.period ?? null}
                organization={settings.organizationName}
                labels={settings.labels}
                design={section.design}
              />
            );
          case "events":
            return (
              <EventsBlock
                key={section.id}
                intro={intro ?? introFallbacks.events}
                upcoming={upcoming}
                pastEventCount={pastEventCount}
                labels={settings.labels}
                fallbackPhone={settings.whatsapp}
                design={section.design}
              />
            );
          case "gallery":
            return (
              <GalleryBlock
                key={section.id}
                intro={intro ?? introFallbacks.gallery}
                albums={albums}
                labels={settings.labels}
                design={section.design}
              />
            );
          case "articles":
            return (
              <ArticlesBlock
                key={section.id}
                intro={intro ?? introFallbacks.articles}
                articles={latestArticles}
                labels={settings.labels}
                design={section.design}
              />
            );
          case "testimonials":
            return (
              <TestimonialsBlock
                key={section.id}
                intro={intro ?? introFallbacks.testimonials}
                items={testimonials}
                design={section.design}
              />
            );
          case "cta": {
            const parsed = ctaContentSchema.safeParse(section.content);
            return (
              <CtaBlock
                key={section.id}
                cta={parsed.success ? parsed.data : settings.cta}
                labels={settings.labels}
                whatsapp={settings.whatsapp}
                design={section.design}
              />
            );
          }
          default:
            return null;
        }
      })}
      {sections.length === 0 ? (
        <section className="bg-white py-24">
          <div className="container-x text-center text-sm text-slate-500">
            Halaman ini belum memiliki seksi yang diterbitkan.
          </div>
        </section>
      ) : null}
    </>
  );
}

function CustomTicker({
  label,
  items,
  design,
}: {
  label: string;
  items: string[];
  design?: SectionDesign;
}) {
  const d = design ?? defaultSectionDesign;
  const doubled = [...items, ...items];

  return (
    <div
      className={cn(
        "relative overflow-hidden border-y border-white/10 bg-navy-900 py-4",
        sectionDesignClassName(d),
      )}
      style={sectionDesignStyle(d)}
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-navy-900 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-navy-900 to-transparent" />
      <div
        className="flex w-max animate-marquee items-center gap-10"
        aria-label={`${label}: ${items.join(", ")}`}
      >
        {doubled.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="flex items-center gap-10 text-[11px] font-bold uppercase tracking-[0.22em] text-white/45"
            aria-hidden={index >= items.length}
          >
            {item}
            <Sparkles className="h-3.5 w-3.5 text-gold-500/80" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}
