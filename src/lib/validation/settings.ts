import { z } from "zod";
import {
  assetPathSchema,
  contentStatusSchema,
  seedKeySchema,
  seoSchema,
  slugSchema,
  statSchema,
  urlPathSchema,
  whatsappNumberSchema,
} from "./common.ts";
import { ctaContentSchema } from "./pages.ts";

/* ------------------------------------------------------------------ */
/* Identitas, kontak, dan media sosial                                 */
/* ------------------------------------------------------------------ */

export const siteSettingsInputSchema = z.object({
  seedKey: seedKeySchema,
  key: z.literal("global").default("global"),
  organizationName: z.string().trim().min(1).max(120),
  shortName: z.string().trim().min(1).max(40),
  fullName: z.string().trim().min(3).max(240),
  university: z.string().trim().min(3).max(240),
  tagline: z.string().trim().min(3).max(240),
  period: z.string().trim().min(1).max(40),
  logo: assetPathSchema,
  email: z.string().trim().email(),
  whatsapp: whatsappNumberSchema,
  whatsappDisplay: z.string().trim().min(1).max(40),
  whatsappGroup: z.string().trim().url().or(z.literal("")),
  instagram: z.string().trim().url(),
  instagramHandle: z.string().trim().min(1).max(80),
  address: z.string().trim().min(10).max(600),
  addressShort: z.string().trim().min(3).max(200),
  mapsUrl: z.string().trim().url(),
  officeHours: z.string().trim().min(3).max(160),
  stats: z.array(statSchema).min(1),
  footer: z.object({
    description: z.string().trim().min(10).max(800),
    copyright: z.string().trim().min(3).max(200),
    credit: z.string().trim().min(3).max(200),
  }),
  labels: z.object({
    readMore: z.string().trim().min(1).max(60),
    viewAll: z.string().trim().min(1).max(60),
    register: z.string().trim().min(1).max(60),
    viewDetail: z.string().trim().min(1).max(60),
    contactUs: z.string().trim().min(1).max(60),
    joinCta: z.string().trim().min(1).max(60),
    backHome: z.string().trim().min(1).max(60),
    all: z.string().trim().min(1).max(60),
    noResults: z.string().trim().min(1).max(120),
    registrationClosed: z.string().trim().min(1).max(60),
    activityFinished: z.string().trim().min(1).max(60),
    viewGallery: z.string().trim().min(1).max(60),
  }),
  cta: ctaContentSchema,
  seo: seoSchema.optional(),
});

export const siteSettingsUpdateSchema = siteSettingsInputSchema.partial();

export type SiteSettingsInput = z.infer<typeof siteSettingsInputSchema>;

/* ------------------------------------------------------------------ */
/* SEO global                                                          */
/* ------------------------------------------------------------------ */

export const seoContentSchema = z.object({
  title: z.string().trim().min(3).max(200),
  titleTemplate: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(400),
  keywords: z.array(z.string().trim().min(1)).min(1),
  ogImage: z.object({
    url: assetPathSchema,
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: z.string().trim().min(1).max(300),
  }),
  locale: z.string().trim().min(2).max(20),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  robots: z.object({
    index: z.boolean(),
    follow: z.boolean(),
  }),
  address: z.object({
    streetAddress: z.string().trim().min(3).max(300),
    addressLocality: z.string().trim().min(1).max(120),
    addressRegion: z.string().trim().min(1).max(120),
    postalCode: z.string().trim().min(1).max(20),
    addressCountry: z.string().trim().min(2).max(2),
  }),
});

export type SeoContentInput = z.infer<typeof seoContentSchema>;

/* ------------------------------------------------------------------ */
/* Navigasi                                                            */
/* ------------------------------------------------------------------ */

export const navigationChildSchema = z.object({
  label: z.string().trim().min(1).max(60),
  href: urlPathSchema,
  order: z.number().int().min(0),
  visible: z.boolean(),
});

export const navigationItemSchema = z.object({
  label: z.string().trim().min(1).max(60),
  href: urlPathSchema,
  order: z.number().int().min(0),
  visible: z.boolean(),
  children: z.array(navigationChildSchema).max(12).optional(),
});

export const navigationInputSchema = z.object({
  seedKey: seedKeySchema,
  key: z.literal("main").default("main"),
  items: z.array(navigationItemSchema).min(1),
  cta: z.object({
    label: z.string().trim().min(1).max(60),
    href: urlPathSchema,
    visible: z.boolean(),
  }),
  status: contentStatusSchema,
});

export const navigationUpdateSchema = navigationInputSchema.partial();

export type NavigationInput = z.infer<typeof navigationInputSchema>;

/* ------------------------------------------------------------------ */
/* Tema tampilan                                                       */
/* ------------------------------------------------------------------ */

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

const paletteSchema = z.object({
  "50": hexColorSchema,
  "100": hexColorSchema,
  "200": hexColorSchema,
  "300": hexColorSchema,
  "400": hexColorSchema,
  "500": hexColorSchema,
  "600": hexColorSchema,
  "700": hexColorSchema,
  "800": hexColorSchema,
  "900": hexColorSchema,
  "950": hexColorSchema,
});

export const themeInputSchema = z.object({
  seedKey: seedKeySchema,
  key: slugSchema,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400),
  colors: z.object({
    navy: paletteSchema,
    royal: paletteSchema,
    gold: paletteSchema,
    ink: hexColorSchema,
    mist: hexColorSchema,
  }),
  fonts: z.object({
    sans: z.string().trim().min(1).max(200),
    display: z.string().trim().min(1).max(200),
  }),
  radius: z.object({
    xl: z.string().trim().min(1).max(40),
    "2xl": z.string().trim().min(1).max(40),
    "3xl": z.string().trim().min(1).max(40),
    "4xl": z.string().trim().min(1).max(40),
  }),
  shadows: z.object({
    soft: z.string().trim().min(1).max(300),
    card: z.string().trim().min(1).max(300),
    glow: z.string().trim().min(1).max(300),
  }),
  active: z.boolean(),
  status: contentStatusSchema,
});

export const themeUpdateSchema = themeInputSchema.partial();

export type ThemeInput = z.infer<typeof themeInputSchema>;
