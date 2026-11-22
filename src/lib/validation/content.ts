import { z } from "zod";
import {
  assetPathSchema,
  contentStatusSchema,
  dateStringSchema,
  seedKeySchema,
  slugSchema,
} from "./common.ts";

/* ------------------------------------------------------------------ */
/* Artikel                                                             */
/* ------------------------------------------------------------------ */

export const articleInputSchema = z.object({
  seedKey: seedKeySchema,
  title: z.string().trim().min(3).max(200),
  slug: slugSchema,
  category: z.string().trim().min(1).max(80),
  thumbnail: assetPathSchema,
  date: dateStringSchema,
  excerpt: z.string().trim().min(10).max(600),
  author: z.string().trim().min(1).max(120),
  authorRole: z.string().trim().max(160),
  readMinutes: z.number().int().min(1).max(120),
  content: z.string().min(1, "Isi artikel wajib diisi."),
  tags: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  published: z.boolean(),
  featured: z.boolean(),
  status: contentStatusSchema,
});

export const articleUpdateSchema = articleInputSchema.partial();

export type ArticleInput = z.infer<typeof articleInputSchema>;

/* ------------------------------------------------------------------ */
/* Kegiatan                                                            */
/* ------------------------------------------------------------------ */

export const eventRegistrationStatuses = [
  "open",
  "closing-soon",
  "closed",
  "completed",
] as const;

export const eventRegistrationStatusSchema = z.enum(eventRegistrationStatuses);

export type EventRegistrationStatus = z.infer<
  typeof eventRegistrationStatusSchema
>;

export const eventAgendaItemSchema = z.object({
  time: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(200),
});

export const eventInputSchema = z.object({
  seedKey: seedKeySchema,
  slug: slugSchema,
  title: z.string().trim().min(3).max(200),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().min(10).max(600),
  content: z.array(z.string().trim().min(1)).min(1),
  poster: assetPathSchema,
  date: dateStringSchema,
  time: z.string().trim().min(1).max(80),
  location: z.string().trim().min(1).max(200),
  registrationStatus: eventRegistrationStatusSchema,
  statusLabel: z.string().trim().min(1).max(80),
  registrationNote: z.string().trim().max(400),
  quota: z.string().trim().max(120),
  whatsapp: z
    .string()
    .trim()
    .regex(/^[0-9]{8,15}$/, "Nomor WhatsApp kegiatan tidak valid.")
    .optional(),
  agenda: z.array(eventAgendaItemSchema),
  featured: z.boolean().optional(),
  order: z.number().int().min(0),
  status: contentStatusSchema,
});

export const eventUpdateSchema = eventInputSchema.partial();

export type EventInput = z.infer<typeof eventInputSchema>;

/* ------------------------------------------------------------------ */
/* Program kerja                                                       */
/* ------------------------------------------------------------------ */

export const programInputSchema = z.object({
  seedKey: seedKeySchema,
  slug: slugSchema,
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(600),
  longDescription: z.string().trim().min(10),
  image: assetPathSchema,
  category: z.string().trim().min(1).max(80),
  visible: z.boolean(),
  order: z.number().int().min(0),
  highlights: z.array(z.string().trim().min(1)).min(1),
  schedule: z.string().trim().min(1).max(160),
  status: contentStatusSchema,
});

export const programUpdateSchema = programInputSchema.partial();

export type ProgramInput = z.infer<typeof programInputSchema>;

/* ------------------------------------------------------------------ */
/* Pengurus                                                            */
/* ------------------------------------------------------------------ */

export const leaderInputSchema = z.object({
  seedKey: seedKeySchema,
  slug: slugSchema,
  name: z.string().trim().min(2).max(120),
  role: z.string().trim().min(1).max(120),
  division: z.string().trim().min(1).max(80),
  photo: assetPathSchema,
  period: z.string().trim().min(1).max(40),
  order: z.number().int().min(0),
  bio: z.string().trim().min(1).max(600),
  instagram: z.string().trim().url().optional().or(z.literal("")),
  status: contentStatusSchema,
});

export const leaderUpdateSchema = leaderInputSchema.partial();

export type LeaderInput = z.infer<typeof leaderInputSchema>;

/* ------------------------------------------------------------------ */
/* Testimoni                                                           */
/* ------------------------------------------------------------------ */

export const testimonialInputSchema = z.object({
  seedKey: seedKeySchema,
  slug: slugSchema,
  quote: z.string().trim().min(10).max(1000),
  name: z.string().trim().min(2).max(120),
  role: z.string().trim().min(1).max(160),
  year: z.string().trim().min(1).max(60),
  order: z.number().int().min(0),
  status: contentStatusSchema,
});

export const testimonialUpdateSchema = testimonialInputSchema.partial();

export type TestimonialInput = z.infer<typeof testimonialInputSchema>;

/* ------------------------------------------------------------------ */
/* Galeri                                                              */
/* ------------------------------------------------------------------ */

export const galleryImageSchema = z.object({
  src: assetPathSchema,
  alt: z.string().trim().min(1).max(200),
  caption: z.string().trim().max(300),
  order: z.number().int().min(0),
});

export const galleryInputSchema = z.object({
  seedKey: seedKeySchema,
  slug: slugSchema,
  title: z.string().trim().min(3).max(200),
  album: z.string().trim().min(1).max(80),
  date: dateStringSchema,
  cover: assetPathSchema,
  description: z.string().trim().min(10).max(600),
  images: z.array(galleryImageSchema).min(1),
  order: z.number().int().min(0),
  status: contentStatusSchema,
});

export const galleryUpdateSchema = galleryInputSchema.partial();

export type GalleryInput = z.infer<typeof galleryInputSchema>;

/* ------------------------------------------------------------------ */
/* Kolaborasi & Mitra                                                  */
/* ------------------------------------------------------------------ */

export const partnerCategories = [
  "kolaborasi",
  "sponsorship",
  "mitra-institusi",
] as const;

export type PartnerCategory = (typeof partnerCategories)[number];

const partnerLinkSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "URL website harus diawali http:// atau https://.");

export const partnerInputSchema = z.object({
  seedKey: seedKeySchema,
  slug: slugSchema,
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(400),
  websiteUrl: partnerLinkSchema,
  category: z.enum(partnerCategories),
  logo: z.union([assetPathSchema, z.literal("")]),
  logoPublicId: z.string().trim().max(500).optional(),
  order: z.number().int().min(0),
  active: z.boolean(),
  status: contentStatusSchema,
});

export const partnerUpdateSchema = partnerInputSchema.partial();

export type PartnerInput = z.infer<typeof partnerInputSchema>;

/* ------------------------------------------------------------------ */
/* Media (Cloudinary)                                                  */
/* ------------------------------------------------------------------ */

export const mediaResourceTypes = ["image", "video", "raw"] as const;

export const mediaInputSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  originalName: z.string().trim().min(1).max(255),
  secureUrl: z.string().trim().url(),
  publicId: z.string().trim().min(1).max(500),
  resourceType: z.enum(mediaResourceTypes),
  format: z.string().trim().min(1).max(20),
  width: z.number().int().min(0).optional(),
  height: z.number().int().min(0).optional(),
  bytes: z.number().int().min(0),
  folder: z.string().trim().max(300),
  alt: z.string().trim().max(300),
  caption: z.string().trim().max(600),
  uploadedBy: z.string().regex(/^[a-f0-9]{24}$/i).nullable().optional(),
});

export const mediaUpdateSchema = mediaInputSchema.partial();

export type MediaInput = z.infer<typeof mediaInputSchema>;

/* ------------------------------------------------------------------ */
/* Banner                                                              */
/* ------------------------------------------------------------------ */

export const bannerPlacements = ["hero", "homepage", "global", "page"] as const;

export type BannerPlacement = (typeof bannerPlacements)[number];

export const bannerInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  image: assetPathSchema,
  mobileImage: assetPathSchema.optional(),
  link: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) =>
        value === "" ||
        (value.startsWith("/") && !value.startsWith("//")) ||
        /^https?:\/\//i.test(value),
      "Tautan banner harus berupa path internal (/) atau URL http(s).",
    )
    .optional(),
  placement: z.enum(bannerPlacements),
  pageSlug: slugSchema.optional(),
  startDate: dateStringSchema.optional(),
  endDate: dateStringSchema.optional(),
  order: z.number().int().min(0),
  active: z.boolean(),
  status: contentStatusSchema,
});

export const bannerUpdateSchema = bannerInputSchema.partial();

export type BannerInput = z.infer<typeof bannerInputSchema>;
