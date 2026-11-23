import { Fragment } from "react";
import { Hero } from "@/components/home/Hero";
import { BannerSlot } from "@/components/banners/BannerSlot";
import { Ticker } from "@/components/home/Ticker";
import {
  AboutBlock,
  ArticlesBlock,
  CtaBlock,
  EventsBlock,
  GalleryBlock,
  LeadershipBlock,
  ProgramsBlock,
  TestimonialsBlock,
} from "@/components/site/HomeBlocks";
import { PartnersBlock } from "@/components/site/PartnersBlock";
import {
  getAboutContent,
  getActiveLeadershipShowcase,
  getEvents,
  getGalleryAlbums,
  getHomeSections,
  getPartners,
  getPrograms,
  getPublishedArticles,
  getPublishedPageSections,
  getTestimonials,
  getUpcomingEvents,
  hasPageSections,
} from "@/lib/cms";
import { siteSettings } from "@/lib/cms/public";
import { resolveLeadershipHome } from "@/lib/leadership-home";
import { sectionIntroSchema } from "@/lib/validation/pages";
import { ctaContentSchema } from "@/lib/validation/pages";
import type { SectionDesign } from "@/lib/section-design";
import type { SectionIntro } from "@content/types";

interface HomeEntry {
  id: string;
  type: string;
  content: unknown;
  design?: SectionDesign;
}

function introFor(content: unknown, fallback: SectionIntro): SectionIntro {
  const parsed = sectionIntroSchema.safeParse(content);
  return parsed.success && content && Object.keys(content as Record<string, unknown>).length > 0
    ? parsed.data
    : fallback;
}

const defaultOrder = [
  "hero",
  "ticker",
  "about",
  "programs",
  "leadership",
  "events",
  "gallery",
  "articles",
  "testimonials",
  "cta",
] as const;

export default async function HomePage() {
  const [
    settings,
    home,
    about,
    programs,
    leadershipShowcase,
    events,
    upcomingEvents,
    galleryAlbums,
    publishedArticles,
    testimonials,
    partners,
    builderSections,
    homeHasSections,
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
    getPartners(),
    getPublishedPageSections("home"),
    hasPageSections("home"),
  ]);

  const upcoming = upcomingEvents.slice(0, 2);
  const featuredPrograms = programs
    .filter((program) => program.visible)
    .sort((a, b) => a.order - b.order)
    .slice(0, 3);
  const latestArticles = publishedArticles.slice(0, 3);
  const pastEventCount = events.filter((event) => event.status === "completed").length;

  const entries: HomeEntry[] =
    builderSections.length > 0
      ? builderSections
      : homeHasSections
        ? []
        : defaultOrder.map((type) => ({
            id: type,
            type,
            content: null as unknown,
            design: undefined,
          }));

  if (partners.length > 0) {
    const partnerEntry: HomeEntry = {
      id: "mitra",
      type: "mitra",
      content: null,
      design: undefined,
    };
    const ctaIndex = entries.findIndex((section) => section.type === "cta");
    if (ctaIndex >= 0) {
      entries.splice(ctaIndex, 0, partnerEntry);
    } else {
      entries.push(partnerEntry);
    }
  }

  const seen = new Set<string>();
  const blocks = entries
    .filter((section) => {
      if (seen.has(section.type)) return false;
      seen.add(section.type);
      return true;
    })
    .map((section, index) => {
      const type = section.type;
      switch (type) {
        case "hero":
          return (
            <Fragment key={`${type}-${index}`}>
              <Hero content={section.content} design={section.design} />
              <BannerSlot placement="hero" />
            </Fragment>
          );
        case "ticker":
          return (
            <Fragment key={`${type}-${index}`}>
              <Ticker design={section.design} />
              <BannerSlot placement="homepage" />
            </Fragment>
          );
        case "about":
          return (
            <AboutBlock
              key={`${type}-${index}`}
              intro={introFor(section.content, home.about)}
              about={about}
              settings={settings}
              design={section.design}
            />
          );
        case "programs":
          return (
            <ProgramsBlock
              key={`${type}-${index}`}
              intro={introFor(section.content, home.programs)}
              programs={featuredPrograms}
              labels={settings.labels}
              design={section.design}
            />
          );
        case "leadership":
          return (
            <LeadershipBlock
              key={`${type}-${index}`}
              intro={introFor(section.content, home.leadership)}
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
              key={`${type}-${index}`}
              intro={introFor(section.content, home.events)}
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
              key={`${type}-${index}`}
              intro={introFor(section.content, home.gallery)}
              albums={galleryAlbums}
              labels={settings.labels}
              design={section.design}
            />
          );
        case "articles":
          return (
            <ArticlesBlock
              key={`${type}-${index}`}
              intro={introFor(section.content, home.articles)}
              articles={latestArticles}
              labels={settings.labels}
              design={section.design}
            />
          );
        case "testimonials":
          return (
            <TestimonialsBlock
              key={`${type}-${index}`}
              intro={introFor(section.content, home.testimonials)}
              items={testimonials}
              design={section.design}
            />
          );
        case "mitra":
          return (
            <PartnersBlock
              key={`${type}-${index}`}
              partners={partners}
              design={section.design}
            />
          );
        case "cta": {
          const parsed = ctaContentSchema.safeParse(section.content);
          return (
            <CtaBlock
              key={`${type}-${index}`}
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
    });

  return <>{blocks}</>;
}
