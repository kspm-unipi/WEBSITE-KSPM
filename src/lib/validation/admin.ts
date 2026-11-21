import { z } from "zod";
import {
  adminRoleSchema,
  adminRoles,
  assetPathSchema,
  objectIdSchema,
  seedKeySchema,
} from "./common.ts";

/* ------------------------------------------------------------------ */
/* Administrator                                                       */
/* ------------------------------------------------------------------ */

const avatarInputSchema = z.union([assetPathSchema, z.literal("")]);

export const adminInputSchema = z.object({
  seedKey: seedKeySchema,
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  role: adminRoleSchema,
  isActive: z.boolean(),
  avatar: avatarInputSchema.optional(),
});

export const passwordSchema = z
  .string()
  .min(12, "Password minimal 12 karakter.")
  .max(72, "Password maksimal 72 karakter.")
  .regex(/[a-z]/, "Password harus mengandung huruf kecil.")
  .regex(/[A-Z]/, "Password harus mengandung huruf besar.")
  .regex(/[0-9]/, "Password harus mengandung angka.");

export const adminCreateSchema = adminInputSchema.extend({
  password: passwordSchema,
});

export const adminUpdateSchema = adminInputSchema.partial();

export const adminSelfPasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: passwordSchema,
});

export const passwordResetRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export const passwordResetSubmitSchema = z.object({
  token: z.string().trim().regex(/^[a-f0-9]{64}$/i, "Token reset tidak valid."),
  password: passwordSchema,
});

export type AdminInput = z.infer<typeof adminInputSchema>;

/* ------------------------------------------------------------------ */
/* Log aktivitas                                                       */
/* ------------------------------------------------------------------ */

export const activityActions = [
  "create",
  "update",
  "delete",
  "restore",
  "revert",
  "publish",
  "unpublish",
  "login",
  "login_failed",
  "login_blocked",
  "logout",
  "password_reset",
  "password_reset_request",
  "password_reset_failed",
  "role_change",
  "status_change",
  "upload",
  "settings_update",
] as const;

export type ActivityAction = (typeof activityActions)[number];

export const activityLogInputSchema = z.object({
  actorId: objectIdSchema.nullable(),
  actorName: z.string().trim().min(1).max(120),
  actorRole: adminRoleSchema,
  action: z.enum(activityActions),
  entityType: z.string().trim().min(1).max(80),
  entityId: z.string().trim().max(120).optional(),
  description: z.string().trim().min(1).max(600),
  metadata: z.record(z.string(), z.unknown()).optional(),
  ip: z.string().trim().max(80).optional(),
  userAgent: z.string().trim().max(500).optional(),
});

export type ActivityLogInput = z.infer<typeof activityLogInputSchema>;

export const adminQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  role: z.enum(["all", ...adminRoles]).optional().default("all"),
  status: z.enum(["all", "active", "inactive"]).optional().default("all"),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  perPage: z.coerce.number().int().min(5).max(100).optional().default(20),
});

export type AdminQuery = z.infer<typeof adminQuerySchema>;

export const activityQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  action: z.enum(["all", ...activityActions]).optional().default("all"),
  entity: z.string().trim().max(80).optional().default(""),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  perPage: z.coerce.number().int().min(5).max(100).optional().default(30),
});

export type ActivityQuery = z.infer<typeof activityQuerySchema>;
