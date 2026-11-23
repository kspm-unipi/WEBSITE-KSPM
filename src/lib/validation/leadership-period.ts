import { z } from "zod";

export const leadershipPeriodLabelSchema = z
  .string()
  .trim()
  .min(4, "Nama periode minimal 4 karakter.")
  .max(40, "Nama periode maksimal 40 karakter.");

export const leadershipPeriodCreateSchema = z.object({
  label: leadershipPeriodLabelSchema,
  order: z.coerce.number().int().min(0).max(999).optional().default(0),
  active: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
  note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional().default(""),
});

/** PATCH harus benar-benar parsial: jangan membawa default dari skema create. */
export const leadershipPeriodUpdateSchema = z.object({
  label: leadershipPeriodLabelSchema.optional(),
  order: z.coerce.number().int().min(0).max(999).optional(),
  active: z.boolean().optional(),
  published: z.boolean().optional(),
  note: z.string().trim().max(300, "Catatan maksimal 300 karakter.").optional(),
});

export const leadershipPeriodQuerySchema = z.object({
  q: z.string().trim().max(80).optional().default(""),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  perPage: z.coerce.number().int().min(5).max(100).optional().default(10),
});

export type LeadershipPeriodCreateInput = z.infer<typeof leadershipPeriodCreateSchema>;
export type LeadershipPeriodUpdateInput = z.infer<typeof leadershipPeriodUpdateSchema>;
export type LeadershipPeriodQuery = z.infer<typeof leadershipPeriodQuerySchema>;

export interface LeadershipPeriodOption {
  id: string;
  label: string;
  order: number;
  active: boolean;
  published: boolean;
  leaderCount: number;
}

export interface LeadershipPeriodListRow extends LeadershipPeriodOption {
  publishedCount: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadershipPeriodListResult {
  items: LeadershipPeriodListRow[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
}
