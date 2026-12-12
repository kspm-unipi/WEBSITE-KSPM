import { z } from "zod";

const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

/**
 * Field kredensial boleh dikosongkan: nilai kosong berarti "pertahankan nilai
 * yang sedang aktif", sehingga API Secret tidak pernah dikirim balik ke form.
 */
const cloudNameField = z.preprocess(
  blankToUndefined,
  z
    .string()
    .trim()
    .min(2, "Cloud name minimal 2 karakter.")
    .max(64, "Cloud name maksimal 64 karakter.")
    .regex(
      /^[a-z0-9][a-z0-9_-]*$/i,
      "Cloud name hanya boleh berisi huruf, angka, strip, dan garis bawah.",
    )
    // Cloudinary menyimpan cloud_name huruf kecil; normalisasi agar konsisten
    // dengan nilai environment dan URL res.cloudinary.com yang dihasilkan.
    .transform((value) => value.toLowerCase())
    .optional(),
);

const apiKeyField = z.preprocess(
  blankToUndefined,
  z
    .string()
    .trim()
    .min(8, "API Key minimal 8 karakter.")
    .max(64, "API Key maksimal 64 karakter.")
    .optional(),
);

const apiSecretField = z.preprocess(
  blankToUndefined,
  z
    .string()
    .trim()
    .min(8, "API Secret minimal 8 karakter.")
    .max(128, "API Secret maksimal 128 karakter.")
    .optional(),
);

export const cloudinaryIntegrationInputSchema = z.object({
  cloudName: cloudNameField,
  apiKey: apiKeyField,
  apiSecret: apiSecretField,
});

export type CloudinaryIntegrationInput = z.infer<
  typeof cloudinaryIntegrationInputSchema
>;
