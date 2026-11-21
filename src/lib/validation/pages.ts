import { z } from "zod";
import {
  assetPathSchema,
  contentStatusSchema,
  seedKeySchema,
  seoSchema,
  slugSchema,
  urlPathSchema,
} from "./common.ts";

/* ------------------------------------------------------------------ */
/* Potongan konten yang dipakai banyak halaman                         */
/* ------------------------------------------------------------------ */

export const pageIntroSchema = z.object({
  eyebrow: z.string().trim().min(1).max(80),
  title: z.string().trim().min(3).max(300),
  highlight: z.string().trim().max(120).optional(),
  description: z.string().trim().min(10).max(600),
});

export const sectionIntroSchema = pageIntroSchema;

export const ctaContentSchema = z.object({
  eyebrow: z.string().trim().min(1).max(80),
  title: z.string().trim().min(3).max(300),
  highlight: z.string().trim().max(120),
  description: z.string().trim().min(10).max(600),
  whatsappMessage: z.string().trim().min(10).max(1000),
});

export const heroContentSchema = z.object({
  eyebrow: z.string().trim().max(120),
  title: z.string().trim().min(3).max(300),
  highlight: z.string().trim().max(120),
  description: z.string().trim().max(600),
  background: z.union([assetPathSchema, z.literal("")]).optional(),
  image: z.union([assetPathSchema, z.literal("")]).optional(),
  imagePublicId: z.string().trim().max(300).optional(),
  imageAlt: z.string().trim().max(300),
  primaryCta: z.object({
    label: z.string().trim().max(60),
    href: urlPathSchema,
  }),
  secondaryCta: z.object({
    label: z.string().trim().max(60),
    href: urlPathSchema,
  }),
  /* Elemen hero yang dapat dikelola terpisah dari dashboard. */
  label: z.string().trim().max(120).optional(),
  badgeText: z.string().trim().max(80).optional(),
  showEyebrow: z.boolean().optional(),
  showBadge: z.boolean().optional(),
  showBadgeDot: z.boolean().optional(),
  showTitle: z.boolean().optional(),
  showDescription: z.boolean().optional(),
  showPrimaryCta: z.boolean().optional(),
  showSecondaryCta: z.boolean().optional(),
  showStats: z.boolean().optional(),
  stats: z.array(z.string().trim().min(3).max(160)).max(6).optional(),
  showPortfolioCard: z.boolean().optional(),
  portfolioLabel: z.string().trim().max(80).optional(),
  portfolioRows: z.array(z.string().trim().min(3).max(80)).max(6).optional(),
  showWorkshopCard: z.boolean().optional(),
  workshopEyebrow: z.string().trim().max(80).optional(),
  workshopTitle: z.string().trim().max(120).optional(),
  showYearBadge: z.boolean().optional(),
  yearBadgeText: z.string().trim().max(60).optional(),
  showMediaLabel: z.boolean().optional(),
  mediaLabel: z.string().trim().max(120).optional(),
  mediaTitle: z.string().trim().max(160).optional(),
  showMediaIcon: z.boolean().optional(),
  backgroundOverlay: z.number().int().min(0).max(90).optional(),
  imageOverlay: z.number().int().min(0).max(90).optional(),
  backgroundPosition: z.enum(["center", "top", "bottom", "left", "right"]).optional(),
  showGrid: z.boolean().optional(),
  showGlows: z.boolean().optional(),
});

export const tickerContentSchema = z.object({
  label: z.string().trim().min(1).max(80),
  items: z.array(z.string().trim().min(1).max(120)).min(1),
});

/* ------------------------------------------------------------------ */
/* Halaman Tentang                                                     */
/* ------------------------------------------------------------------ */

export const valueItemSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(400),
  icon: z.enum(["integrity", "innovation", "collaboration", "professionalism"]),
});

export const timelineItemSchema = z.object({
  year: z.string().trim().min(1).max(20),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(600),
});

export const aboutContentSchema = z.object({
  intro: pageIntroSchema,
  eyebrow: z.string().trim().min(1).max(80),
  title: z.string().trim().min(3).max(300),
  highlight: z.string().trim().max(120),
  paragraphs: z.array(z.string().trim().min(10)).min(1),
  image: assetPathSchema,
  imagePublicId: z.string().trim().max(300).optional(),
  imageAlt: z.string().trim().min(1).max(300),
  imageCaption: z.string().trim().max(160),
  vision: z.string().trim().min(10),
  mission: z.array(z.string().trim().min(10)).min(1),
  values: z.array(valueItemSchema).min(1),
  timeline: z.array(timelineItemSchema).min(1),
  timelineTitle: z.string().trim().min(1).max(160),
  timelineDescription: z.string().trim().min(10).max(600),
  quote: z.object({
    text: z.string().trim().min(10),
    name: z.string().trim().min(2).max(120),
    role: z.string().trim().min(1).max(160),
  }),
});

/* ------------------------------------------------------------------ */
/* Konten halaman lain                                                 */
/* ------------------------------------------------------------------ */

export const leadershipPageSchema = z.object({
  intro: pageIntroSchema,
  periodNote: z.string().trim().min(1).max(160),
  joinNote: z.string().trim().min(10).max(600),
});

export const programsPageSchema = z.object({
  intro: pageIntroSchema,
  note: z.string().trim().min(10).max(600),
});

export const eventsPageSchema = z.object({
  intro: pageIntroSchema,
  upcomingTitle: z.string().trim().min(1).max(160),
  upcomingDescription: z.string().trim().min(10).max(600),
  archiveTitle: z.string().trim().min(1).max(160),
  archiveDescription: z.string().trim().min(10).max(600),
  emptyText: z.string().trim().min(1).max(300),
});

export const articlesPageSchema = z.object({
  intro: pageIntroSchema,
  featuredLabel: z.string().trim().min(1).max(80),
  emptyText: z.string().trim().min(1).max(300),
});

export const galleryPageSchema = z.object({
  intro: pageIntroSchema,
  collection: sectionIntroSchema,
  albumsLabel: z.string().trim().min(1).max(80),
  emptyText: z.string().trim().min(1).max(300),
});

export const contactPageSchema = z.object({
  intro: pageIntroSchema,
  formTitle: z.string().trim().min(1).max(160),
  formDescription: z.string().trim().min(10).max(600),
  channelTitle: z.string().trim().min(1).max(160),
  channelDescription: z.string().trim().min(10).max(600),
  mapTitle: z.string().trim().min(1).max(160),
  mapDescription: z.string().trim().min(10).max(600),
});

export const notFoundContentSchema = z.object({
  eyebrow: z.string().trim().min(1).max(20),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(600),
});

export const joinPageSchema = z.object({
  intro: pageIntroSchema,
  benefitsTitle: z.string().trim().min(1).max(160),
  benefitsDescription: z.string().trim().min(10).max(600),
  benefits: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        description: z.string().trim().min(10).max(600),
      }),
    )
    .min(1),
  stepsTitle: z.string().trim().min(1).max(160),
  stepsDescription: z.string().trim().min(10).max(600),
  steps: z
    .array(
      z.object({
        step: z.string().trim().min(1).max(10),
        title: z.string().trim().min(1).max(160),
        description: z.string().trim().min(10).max(600),
      }),
    )
    .min(1),
  formTitle: z.string().trim().min(1).max(160),
  formDescription: z.string().trim().min(10).max(600),
  faqTitle: z.string().trim().min(1).max(160),
  faqDescription: z.string().trim().min(10).max(600),
  faq: z
    .array(
      z.object({
        question: z.string().trim().min(3).max(300),
        answer: z.string().trim().min(10).max(1200),
      }),
    )
    .min(1),
  divisions: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(120),
        value: z.string().trim().min(1).max(120),
      }),
    )
    .min(1),
});

/* ------------------------------------------------------------------ */
/* Skema halaman per slug                                              */
/* ------------------------------------------------------------------ */

export const pageContentSchemas = {
  home: z.object({}),
  tentang: aboutContentSchema,
  pengurus: leadershipPageSchema,
  "program-kerja": programsPageSchema,
  kegiatan: eventsPageSchema,
  artikel: articlesPageSchema,
  galeri: galleryPageSchema,
  kontak: contactPageSchema,
  bergabung: joinPageSchema,
  "not-found": notFoundContentSchema,
} as const;

export type PageSlug = keyof typeof pageContentSchemas;

export const pageSlugs = Object.keys(pageContentSchemas) as PageSlug[];

/* ------------------------------------------------------------------ */
/* Bagian halaman (website builder)                                    */
/* ------------------------------------------------------------------ */

export const pageSectionTypes = [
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
  "custom",
] as const;

export const pageSectionTypeSchema = z.enum(pageSectionTypes);

export type PageSectionType = z.infer<typeof pageSectionTypeSchema>;

export const sectionContentSchemas = {
  hero: heroContentSchema,
  ticker: tickerContentSchema,
  about: sectionIntroSchema,
  programs: sectionIntroSchema,
  leadership: sectionIntroSchema,
  events: sectionIntroSchema,
  gallery: sectionIntroSchema,
  articles: sectionIntroSchema,
  testimonials: sectionIntroSchema,
  cta: ctaContentSchema,
  custom: z.unknown(),
} as const;

/* ------------------------------------------------------------------ */
/* Input halaman dan bagian                                            */
/* ------------------------------------------------------------------ */

export const pageInputSchema = z.object({
  seedKey: seedKeySchema,
  slug: slugSchema,
  route: urlPathSchema,
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(600),
  content: z.unknown(),
  seo: seoSchema.optional(),
  order: z.number().int().min(0),
  isSystem: z.boolean(),
  status: contentStatusSchema,
});

export const pageUpdateSchema = pageInputSchema.partial();

export const pageSectionInputSchema = z.object({
  seedKey: seedKeySchema,
  pageSlug: slugSchema,
  key: slugSchema,
  type: pageSectionTypeSchema,
  title: z.string().trim().min(1).max(160),
  content: z.unknown(),
  order: z.number().int().min(0),
  visible: z.boolean(),
  status: contentStatusSchema,
});

export const pageSectionUpdateSchema = pageSectionInputSchema.partial();

export type PageInput = z.infer<typeof pageInputSchema>;
export type PageSectionInput = z.infer<typeof pageSectionInputSchema>;
