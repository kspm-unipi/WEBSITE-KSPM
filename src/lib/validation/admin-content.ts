import { z } from "zod";
import {
  assetPathSchema,
  contentStatuses,
  dateStringSchema,
  emptyStringToUndefined,
  seoSchema,
  slugSchema,
  urlPathSchema,
} from "./common.ts";
import {
  articleInputSchema,
  bannerInputSchema,
  eventInputSchema,
  galleryInputSchema,
  leaderInputSchema,
  partnerInputSchema,
  programInputSchema,
  testimonialInputSchema,
} from "./content.ts";
import { pageInputSchema } from "./pages.ts";

/* Skema admin: status workflow diatur lewat endpoint khusus, seedKey tidak
   dikirim dari form, dan setiap konten dapat menyimpan metadata SEO. */

export const articleAdminSchema = articleInputSchema
  .omit({ seedKey: true, published: true, status: true })
  .extend({ seo: seoSchema.optional() });

export const eventAdminSchema = eventInputSchema
  .omit({ seedKey: true, status: true, whatsapp: true })
  .extend({
    whatsapp: emptyStringToUndefined(
      z
        .string()
        .trim()
        .regex(/^[0-9]{8,15}$/, "Nomor WhatsApp kegiatan tidak valid.")
        .optional(),
    ),
    seo: seoSchema.optional(),
  });

export const programAdminSchema = programInputSchema
  .omit({ seedKey: true, status: true })
  .extend({ seo: seoSchema.optional() });

export const leaderAdminSchema = leaderInputSchema
  .omit({ seedKey: true, status: true })
  .extend({ seo: seoSchema.optional() });

export const testimonialAdminSchema = testimonialInputSchema
  .omit({ seedKey: true, status: true })
  .extend({ seo: seoSchema.optional() });

export const galleryAdminSchema = galleryInputSchema
  .omit({ seedKey: true, status: true })
  .extend({ seo: seoSchema.optional() });

export const partnerAdminSchema = partnerInputSchema.omit({ seedKey: true, status: true });

export const bannerAdminSchema = bannerInputSchema
  .omit({
    status: true,
    mobileImage: true,
    pageSlug: true,
    startDate: true,
    endDate: true,
  })
  .extend({
    mobileImage: emptyStringToUndefined(assetPathSchema.optional()),
    pageSlug: emptyStringToUndefined(slugSchema.optional()),
    startDate: emptyStringToUndefined(dateStringSchema.optional()),
    endDate: emptyStringToUndefined(dateStringSchema.optional()),
    seo: seoSchema.optional(),
  });

export const pageAdminSchema = pageInputSchema
  .omit({ seedKey: true, status: true, isSystem: true, content: true })
  .extend({
    content: z.record(z.string(), z.unknown()).default({}),
    seo: seoSchema.optional(),
  });

export const pageUpdateSchema = pageAdminSchema
  .partial()
  .extend({ content: z.record(z.string(), z.unknown()).optional() });

const navigationChildAdminSchema = z.object({
  label: z.string().trim().min(1, "Label submenu wajib diisi.").max(60),
  href: urlPathSchema,
  visible: z.boolean(),
});

export const navigationAdminSchema = z.object({
  items: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Label menu wajib diisi.").max(60),
        href: urlPathSchema,
        visible: z.boolean(),
        children: z.array(navigationChildAdminSchema).max(12).optional(),
      }),
    )
    .min(1, "Minimal satu menu navigasi.")
    .max(30),
  cta: z.object({
    label: z.string().trim().min(1).max(60),
    href: urlPathSchema,
    visible: z.boolean(),
  }),
});

export const taxonomyAdminSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(80),
  slug: slugSchema,
  description: z.string().trim().max(600),
  order: z.number().int().min(0),
});

export const contentQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  status: z.enum(["all", ...contentStatuses]).optional().default("all"),
  category: z.string().trim().max(80).optional().default(""),
  period: z.string().trim().max(40).optional().default(""),
  sort: z
    .enum(["updated", "created", "title", "order", "date", "published"])
    .optional()
    .default("updated"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  perPage: z.coerce.number().int().min(5).max(100).optional().default(20),
});

export type ContentQuery = z.infer<typeof contentQuerySchema>;

export const workflowActions = [
  "submit_review",
  "publish",
  "unpublish",
  "archive",
  "unarchive",
] as const;

export type WorkflowAction = (typeof workflowActions)[number];

export const workflowActionSchema = z.object({
  action: z.enum(workflowActions),
});

export type ArticleAdminInput = z.infer<typeof articleAdminSchema>;
