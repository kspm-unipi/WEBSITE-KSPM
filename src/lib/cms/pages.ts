import "server-only";
import type { ZodType } from "zod";
import type {
  AboutContent,
  ArticlesPage,
  ContactPage,
  EventsPage,
  GalleryPage,
  HomeContent,
  JoinPage,
  LeadershipPage,
  ProgramsPage,
  SectionIntro,
  SiteSettings,
} from "@content/types";
import { about as fallbackAbout } from "@content/01-HOMEPAGE/about";
import { home as fallbackHome, ticker as fallbackTicker } from "@content/01-HOMEPAGE/sections";
import { hero as fallbackHero } from "@content/01-HOMEPAGE/hero";
import { cta as fallbackCta } from "@content/08-SETTINGS/cta";
import { articlesPage as fallbackArticlesPage } from "@content/03-ARTICLES/articles";
import { eventsPage as fallbackEventsPage } from "@content/05-EVENTS/events";
import { programsPage as fallbackProgramsPage } from "@content/06-PROGRAMS/programs";
import { leadershipPage as fallbackLeadershipPage } from "@content/02-LEADERSHIP/team";
import { galleryPage as fallbackGalleryPage } from "@content/04-GALLERY/gallery";
import { contactPage as fallbackContactPage } from "@content/09-PAGES/contact-page";
import { joinPage as fallbackJoinPage } from "@content/09-PAGES/join-page";
import { normalizeAboutSectionOrder } from "../about-content";
import { connectToDatabase } from "../mongodb";
import { toPlainValue } from "../plain";
import { normalizeSectionDesign, type SectionDesign } from "../section-design";
import { PageModel, type PageDoc } from "@/models/Page";
import { PageSectionModel, type PageSectionDoc } from "@/models/PageSection";
import {
  aboutContentSchema,
  articlesPageSchema,
  contactPageSchema,
  ctaContentSchema,
  eventsPageSchema,
  galleryPageSchema,
  heroContentSchema,
  joinPageSchema,
  leadershipHomeSchema,
  leadershipPageSchema,
  programsPageSchema,
  sectionIntroSchema,
  tickerContentSchema,
  type PageSectionType,
} from "../validation/pages.ts";
import { seoSchema } from "../validation/common.ts";
import { resolveLeadershipHome } from "../leadership-home";
import type { HomeLeadershipContent } from "@content/types";

async function readPageContent<T>(
  slug: string,
  schema: ZodType<T>,
  fallback: T,
): Promise<T> {
  try {
    await connectToDatabase();
    const doc = await PageModel.findOne({
      slug,
      deletedAt: null,
      status: "published",
    })
      .select("content")
      .lean<Pick<PageDoc, "content">>();

    if (doc?.content) {
      const parsed = schema.safeParse(doc.content);
      if (parsed.success) return parsed.data;
    }
  } catch {
    // jatuh ke konten lokal
  }

  return fallback;
}

/**
 * Dokumen halaman yang tersimpan bisa berasal dari versi lama (tanpa field
 * baru). Nilai yang belum ada diisi dari konten bawaan agar halaman publik
 * dan editor selalu menerima struktur lengkap.
 */
export function mergeAboutContent(stored: AboutContent | null): AboutContent {
  if (!stored) return fallbackAbout;

  const direction =
    stored.direction && fallbackAbout.direction
      ? { ...fallbackAbout.direction, ...stored.direction }
      : (stored.direction ?? fallbackAbout.direction);

  const cta =
    stored.cta && fallbackAbout.cta
      ? { ...fallbackAbout.cta, ...stored.cta }
      : (stored.cta ?? fallbackAbout.cta);

  return {
    ...fallbackAbout,
    ...stored,
    intro: { ...fallbackAbout.intro, ...stored.intro },
    storyCtaPrimary: stored.storyCtaPrimary ?? fallbackAbout.storyCtaPrimary,
    storyCtaSecondary: stored.storyCtaSecondary ?? fallbackAbout.storyCtaSecondary,
    direction,
    cta,
    sectionOrder: normalizeAboutSectionOrder(stored.sectionOrder),
  };
}

export async function getAboutContent(): Promise<AboutContent> {
  const stored = await readPageContent(
    "tentang",
    aboutContentSchema,
    fallbackAbout,
  );
  return mergeAboutContent(stored);
}

export function getArticlesPage(): Promise<ArticlesPage> {
  return readPageContent("artikel", articlesPageSchema, fallbackArticlesPage);
}

export function getEventsPage(): Promise<EventsPage> {
  return readPageContent("kegiatan", eventsPageSchema, fallbackEventsPage);
}

export function getProgramsPage(): Promise<ProgramsPage> {
  return readPageContent(
    "program-kerja",
    programsPageSchema,
    fallbackProgramsPage,
  );
}

/**
 * Konten halaman Pengurus tersimpan bisa berasal dari versi lama tanpa field
 * badge/keterangan periode. Nilai baru diisi bawaan agar halaman publik dan
 * editor selalu menerima struktur lengkap tanpa menyentuh data lama.
 */
export function mergeLeadershipPage(stored: LeadershipPage | null): LeadershipPage {
  if (!stored) return fallbackLeadershipPage;

  return {
    ...fallbackLeadershipPage,
    ...stored,
    intro: { ...fallbackLeadershipPage.intro, ...stored.intro },
    periodNote: stored.periodNote?.trim() || fallbackLeadershipPage.periodNote,
    periodBadge: stored.periodBadge?.trim() || fallbackLeadershipPage.periodBadge,
    periodCaption: stored.periodCaption?.trim() || fallbackLeadershipPage.periodCaption,
    defaultPeriod: stored.defaultPeriod?.trim() ?? "",
  };
}

export async function getLeadershipPage(): Promise<LeadershipPage> {
  const stored = await readPageContent(
    "pengurus",
    leadershipPageSchema,
    fallbackLeadershipPage,
  );

  return mergeLeadershipPage(stored);
}

export function getGalleryPage(): Promise<GalleryPage> {
  return readPageContent("galeri", galleryPageSchema, fallbackGalleryPage);
}

export function getContactPage(): Promise<ContactPage> {
  return readPageContent("kontak", contactPageSchema, fallbackContactPage);
}

export function getJoinPage(): Promise<JoinPage> {
  return readPageContent("bergabung", joinPageSchema, fallbackJoinPage);
}

/* ------------------------------------------------------------------ */
/* Bagian homepage                                                     */
/* ------------------------------------------------------------------ */

export interface HomeSections {
  hero: SiteSettings["hero"];
  ticker: SiteSettings["ticker"];
  tickerLabel: string;
  about: SectionIntro;
  programs: SectionIntro;
  leadership: HomeLeadershipContent;
  events: SectionIntro;
  gallery: SectionIntro;
  articles: SectionIntro;
  testimonials: SectionIntro;
  cta: SiteSettings["cta"];
}

const fallbackSections: HomeSections = {
  hero: fallbackHero,
  ticker: fallbackTicker,
  tickerLabel: fallbackHome.tickerLabel,
  about: fallbackHome.about,
  programs: fallbackHome.programs,
  leadership: fallbackHome.leadership,
  events: fallbackHome.events,
  gallery: fallbackHome.gallery,
  articles: fallbackHome.articles,
  testimonials: fallbackHome.testimonials,
  cta: fallbackCta,
};

export async function getHomeSections(): Promise<HomeSections> {
  try {
    await connectToDatabase();
    const docs = await PageSectionModel.find({
      pageSlug: "home",
      deletedAt: null,
      status: "published",
      visible: true,
    })
      .sort({ order: 1 })
      .lean<PageSectionDoc[]>();

    if (docs.length === 0) return fallbackSections;

    const sections: HomeSections = {
      ...fallbackSections,
      ticker: [...fallbackSections.ticker],
    };

    for (const doc of docs) {
      switch (doc.key) {
        case "hero": {
          const parsed = heroContentSchema.safeParse(doc.content);
          if (parsed.success) {
            const fallbackHero = fallbackSections.hero;
            sections.hero = {
              eyebrow: parsed.data.eyebrow || fallbackHero.eyebrow,
              title: parsed.data.title,
              highlight: parsed.data.highlight,
              description: parsed.data.description || fallbackHero.description,
              background: parsed.data.background || fallbackHero.background,
              image: parsed.data.image || fallbackHero.image,
              imageAlt: parsed.data.imageAlt || fallbackHero.imageAlt,
              primaryCta: parsed.data.primaryCta.label
                ? parsed.data.primaryCta
                : fallbackHero.primaryCta,
              secondaryCta: parsed.data.secondaryCta.label
                ? parsed.data.secondaryCta
                : fallbackHero.secondaryCta,
            };
          }
          break;
        }
        case "ticker": {
          const parsed = tickerContentSchema.safeParse(doc.content);
          if (parsed.success) {
            sections.ticker = parsed.data.items;
            sections.tickerLabel = parsed.data.label;
          }
          break;
        }
        case "leadership": {
          const parsed = leadershipHomeSchema.safeParse(doc.content);
          if (parsed.success) {
            sections.leadership = resolveLeadershipHome(
              parsed.data,
              fallbackSections.leadership,
            );
          }
          break;
        }
        case "about":
        case "programs":
        case "events":
        case "gallery":
        case "articles":
        case "testimonials": {
          const parsed = sectionIntroSchema.safeParse(doc.content);
          if (parsed.success) sections[doc.key] = parsed.data;
          break;
        }
        case "cta": {
          const parsed = ctaContentSchema.safeParse(doc.content);
          if (parsed.success) sections.cta = parsed.data;
          break;
        }
        default:
          break;
      }
    }

    return sections;
  } catch {
    return fallbackSections;
  }
}

export async function getHomeContent(): Promise<HomeContent> {
  const sections = await getHomeSections();

  return {
    tickerLabel: sections.tickerLabel,
    about: sections.about,
    programs: sections.programs,
    leadership: sections.leadership,
    events: sections.events,
    gallery: sections.gallery,
    articles: sections.articles,
    testimonials: sections.testimonials,
  };
}

/* ------------------------------------------------------------------ */
/* SEO per halaman                                                     */
/* ------------------------------------------------------------------ */

export interface PublicPageSeo {
  title?: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
}

export async function getPageSeo(slug: string): Promise<PublicPageSeo | null> {
  try {
    await connectToDatabase();
    const doc = await PageModel.findOne({
      slug,
      deletedAt: null,
      status: "published",
    })
      .select("seo")
      .lean<Pick<PageDoc, "seo">>();

    if (doc?.seo) {
      const parsed = seoSchema.safeParse(doc.seo);
      if (parsed.success && Object.keys(parsed.data).length > 0) {
        return parsed.data;
      }
    }
  } catch {
    // metadata memakai nilai bawaan halaman
  }

  return null;
}

/* ------------------------------------------------------------------ */
/* Website builder: seksi publik dan halaman kustom                    */
/* ------------------------------------------------------------------ */

export interface PublicPageSection {
  id: string;
  key: string;
  type: PageSectionType;
  title: string;
  content: unknown;
  design: SectionDesign;
  order: number;
}

export async function getPublishedPageSections(
  pageSlug: string,
): Promise<PublicPageSection[]> {
  try {
    await connectToDatabase();
    const docs = await PageSectionModel.find({
      pageSlug,
      deletedAt: null,
      status: "published",
      visible: true,
    })
      .sort({ order: 1, createdAt: 1 })
      .lean<PageSectionDoc[]>();

    return docs.map((doc) => ({
      id: String(doc._id),
      key: doc.key,
      type: doc.type,
      title: doc.title,
      content: toPlainValue(doc.content ?? {}),
      design: normalizeSectionDesign(doc.design),
      order: doc.order,
    }));
  } catch {
    return [];
  }
}

/**
 * Membedakan halaman yang belum pernah punya seksi (memakai susunan bawaan)
 * dari halaman yang seluruh seksinya disembunyikan admin.
 */
export async function hasPageSections(pageSlug: string): Promise<boolean> {
  try {
    await connectToDatabase();
    return (await PageSectionModel.countDocuments({ pageSlug, deletedAt: null })) > 0;
  } catch {
    return false;
  }
}

export interface PublicCustomPage {
  id: string;
  slug: string;
  route: string;
  title: string;
  description: string;
  seo: PublicPageSeo | null;
  sections: PublicPageSection[];
}

export async function getCustomPageByRoute(
  route: string,
): Promise<PublicCustomPage | null> {
  try {
    await connectToDatabase();
    const doc = await PageModel.findOne({
      route,
      deletedAt: null,
      status: "published",
      isSystem: false,
    }).lean<PageDoc>();

    if (!doc) return null;

    const sections = await getPublishedPageSections(doc.slug);
    const parsedSeo = doc.seo ? seoSchema.safeParse(doc.seo) : null;

    return {
      id: String(doc._id),
      slug: doc.slug,
      route: doc.route,
      title: doc.title,
      description: doc.description ?? "",
      seo: parsedSeo?.success ? parsedSeo.data : null,
      sections,
    };
  } catch {
    return null;
  }
}

export async function listCustomPageRoutes(): Promise<
  { route: string; updatedAt: Date }[]
> {
  try {
    await connectToDatabase();
    const docs = await PageModel.find({
      deletedAt: null,
      status: "published",
      isSystem: false,
      "seo.noIndex": { $ne: true },
    })
      .select("route updatedAt")
      .lean<Pick<PageDoc, "route" | "updatedAt">[]>();

    return docs
      .filter((doc) => typeof doc.route === "string" && doc.route.startsWith("/"))
      .map((doc) => ({
        route: doc.route,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt) : new Date(),
      }));
  } catch {
    return [];
  }
}
