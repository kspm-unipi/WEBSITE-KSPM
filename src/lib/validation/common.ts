import { z } from "zod";

/** Status alur kerja konten CMS. */
export const contentStatuses = [
  "draft",
  "review",
  "published",
  "archived",
] as const;

export const contentStatusSchema = z.enum(contentStatuses);

export type ContentStatus = z.infer<typeof contentStatusSchema>;

/** Peran administrator. Tidak boleh dipercaya dari input klien tanpa pemeriksaan sesi. */
export const adminRoles = ["super_admin", "admin", "editor", "viewer"] as const;

export const adminRoleSchema = z.enum(adminRoles);

export type AdminRole = z.infer<typeof adminRoleSchema>;

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug wajib diisi.")
  .max(160, "Slug maksimal 160 karakter.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug hanya boleh huruf kecil, angka, dan tanda hubung.",
  );

export const objectIdSchema = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, "ObjectId tidak valid.");

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

export const urlPathSchema = z
  .string()
  .trim()
  .min(1, "Alamat wajib diisi.")
  .max(300, "Alamat maksimal 300 karakter.")
  .refine((value) => value === "/" || /^\/(?!\/)/.test(value), {
    message: "Alamat internal harus diawali satu tanda /.",
  });

/** Mendukung aset lokal (/images/...) dan URL Cloudinary (https://...). */
export const assetPathSchema = z
  .string()
  .trim()
  .min(1, "Lokasi aset wajib diisi.")
  .max(2048, "Lokasi aset terlalu panjang.")
  .refine(
    (value) =>
      value.startsWith("/") ||
      value.startsWith("https://") ||
      value.startsWith("http://"),
    { message: "Aset harus berupa path lokal atau URL http(s)." },
  );

export const whatsappNumberSchema = z
  .string()
  .trim()
  .regex(/^[0-9]{8,15}$/, "Nomor WhatsApp harus 8-15 digit tanpa + atau spasi.");

export const emptyStringToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    schema,
  );

export const seoSchema = z.object({
  title: z.string().trim().max(200).optional(),
  description: z.string().trim().max(400).optional(),
  image: emptyStringToUndefined(assetPathSchema.optional()),
  noIndex: z.boolean().optional(),
});

export const statSchema = z.object({
  value: z.number().finite(),
  suffix: z.string().trim().max(10).optional(),
  label: z.string().trim().min(1).max(80),
});

export const navLinkSchema = z.object({
  label: z.string().trim().min(1).max(60),
  href: urlPathSchema,
});

export const seedKeySchema = z.string().trim().min(1).max(200).optional();

export const auditInputSchema = z.object({
  createdBy: objectIdSchema.nullable().optional(),
  updatedBy: objectIdSchema.nullable().optional(),
});
