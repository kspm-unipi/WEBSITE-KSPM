import "server-only";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { AdminModel, type AdminDoc } from "@/models/Admin";
import { ApiError } from "@/lib/auth/api";
import { logActivity } from "@/lib/auth/audit";
import { hashPassword } from "@/lib/auth/password";
import { createPasswordResetToken } from "@/lib/auth/tokens";
import type { CurrentUser } from "@/lib/auth/session";
import type { AdminRole } from "@/lib/validation/common";
import {
  adminQuerySchema,
  type AdminQuery,
} from "@/lib/validation/admin";
import { siteUrl } from "@/lib/site";

export interface AuditContext {
  ip?: string;
  userAgent?: string;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  avatar: string;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserList {
  items: AdminUserRow[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function serializeAdmin(doc: Record<string, unknown>): AdminUserRow {
  const stringValue = (value: unknown): string =>
    value instanceof Date ? value.toISOString() : value ? String(value) : "";

  return {
    id: String(doc._id ?? ""),
    name: stringValue(doc.name),
    email: stringValue(doc.email),
    role: (doc.role ?? "viewer") as AdminRole,
    isActive: Boolean(doc.isActive),
    avatar: stringValue(doc.avatar),
    lastLoginAt: stringValue(doc.lastLoginAt),
    createdAt: stringValue(doc.createdAt),
    updatedAt: stringValue(doc.updatedAt),
  };
}

const publicFields =
  "name email role isActive avatar lastLoginAt createdAt updatedAt";

export async function listAdmins(rawQuery: Record<string, string | undefined>): Promise<AdminUserList> {
  const query: AdminQuery = adminQuerySchema.parse(rawQuery);
  await connectToDatabase();

  const filter: Record<string, unknown> = { deletedAt: null };

  if (query.role !== "all") filter.role = query.role;
  if (query.status !== "all") filter.isActive = query.status === "active";
  if (query.q) {
    const regex = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const skip = (query.page - 1) * query.perPage;

  const [docs, total] = await Promise.all([
    AdminModel.find(filter)
      .select(publicFields)
      .sort({ role: 1, createdAt: -1 })
      .skip(skip)
      .limit(query.perPage)
      .lean<Record<string, unknown>[]>(),
    AdminModel.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeAdmin),
    total,
    page: query.page,
    perPage: query.perPage,
    pageCount: Math.max(1, Math.ceil(total / query.perPage)),
  };
}

export async function getAdminUser(id: string): Promise<AdminUserRow> {
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "ID pengguna tidak valid.");
  }

  const doc = await AdminModel.findOne({ _id: id, deletedAt: null })
    .select(publicFields)
    .lean<Record<string, unknown>>();

  if (!doc) throw new ApiError(404, "Pengguna tidak ditemukan.");

  return serializeAdmin(doc);
}

async function countActiveSuperAdmins(excludeId?: string): Promise<number> {
  const filter: Record<string, unknown> = {
    role: "super_admin",
    isActive: true,
    deletedAt: null,
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return AdminModel.countDocuments(filter);
}

function assertSuperAdmin(actor: CurrentUser): void {
  if (actor.role !== "super_admin") {
    throw new ApiError(403, "Hanya Super Admin yang dapat mengelola akun pengguna.");
  }
}

function assertCanManage(actor: CurrentUser, targetRole: AdminRole): void {
  if (targetRole === "super_admin" && actor.role !== "super_admin") {
    throw new ApiError(403, "Hanya Super Admin yang dapat mengelola akun Super Admin.");
  }
}

export async function createAdminUser(
  input: {
    name: string;
    email: string;
    role: AdminRole;
    isActive: boolean;
    avatar?: string;
    password: string;
  },
  actor: CurrentUser,
  context?: AuditContext,
): Promise<AdminUserRow> {
  assertSuperAdmin(actor);

  if (input.role === "super_admin" && actor.role !== "super_admin") {
    throw new ApiError(403, "Hanya Super Admin yang dapat membuat akun Super Admin.");
  }

  await connectToDatabase();

  const exists = await AdminModel.exists({ email: input.email });
  if (exists) throw new ApiError(409, "Email tersebut sudah dipakai akun lain.");

  const passwordHash = await hashPassword(input.password);

  const created = await AdminModel.create({
    name: input.name,
    email: input.email,
    role: input.role,
    isActive: input.isActive,
    avatar: input.avatar ?? "",
    passwordHash,
    status: "published",
    tokenVersion: 0,
  });

  const doc = await AdminModel.findById(created._id)
    .select(publicFields)
    .lean<Record<string, unknown>>();

  await logActivity({
    actor,
    action: "create",
    entityType: "admin",
    entityId: String(created._id),
    description: `Menambahkan pengguna ${input.email}.`,
    metadata: { role: input.role, isActive: input.isActive },
    ...context,
  });

  return serializeAdmin(doc ?? {});
}

export async function updateAdminUser(
  id: string,
  input: {
    name?: string;
    email?: string;
    role?: AdminRole;
    isActive?: boolean;
    avatar?: string;
  },
  actor: CurrentUser,
  context?: AuditContext,
): Promise<AdminUserRow> {
  assertSuperAdmin(actor);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "ID pengguna tidak valid.");
  }

  const existing = await AdminModel.findOne({ _id: id, deletedAt: null }).lean<AdminDoc>();
  if (!existing) throw new ApiError(404, "Pengguna tidak ditemukan.");

  assertCanManage(actor, existing.role);

  if (input.role !== undefined && input.role !== existing.role) {
    assertCanManage(actor, input.role);
  }

  if (existing.role === "super_admin") {
    if (input.role !== undefined && input.role !== "super_admin") {
      throw new ApiError(403, "Role akun Super Admin tidak dapat diubah.");
    }
    if (input.isActive === false) {
      throw new ApiError(403, "Akun Super Admin tidak dapat dinonaktifkan.");
    }
  }

  const isSelf = actor.id === id;

  if (isSelf && input.isActive === false) {
    throw new ApiError(400, "Anda tidak dapat menonaktifkan akun sendiri.");
  }

  if (isSelf && input.role !== undefined && input.role !== existing.role) {
    throw new ApiError(400, "Anda tidak dapat mengubah role akun sendiri.");
  }

  const nextRole = input.role ?? existing.role;
  const nextActive = input.isActive ?? existing.isActive;
  const losesSuperAdmin =
    existing.role === "super_admin" && (nextRole !== "super_admin" || !nextActive);

  if (losesSuperAdmin) {
    const others = await countActiveSuperAdmins(id);
    if (others < 1) {
      throw new ApiError(
        409,
        "Harus ada minimal satu Super Admin aktif. Tambahkan Super Admin lain terlebih dahulu.",
      );
    }
  }

  if (input.email && input.email !== existing.email) {
    if (!EMAIL_PATTERN.test(input.email)) {
      throw new ApiError(422, "Format email tidak valid.");
    }
    const taken = await AdminModel.exists({ email: input.email, _id: { $ne: id } });
    if (taken) throw new ApiError(409, "Email tersebut sudah dipakai akun lain.");
  }

  const changes: Record<string, unknown> = {};
  if (input.name !== undefined) changes.name = input.name;
  if (input.email !== undefined) changes.email = input.email;
  if (input.role !== undefined) changes.role = input.role;
  if (input.isActive !== undefined) changes.isActive = input.isActive;
  if (input.avatar !== undefined) changes.avatar = input.avatar;

  const securitySensitive =
    nextRole !== existing.role || nextActive !== existing.isActive || Boolean(input.email);

  if (securitySensitive) {
    changes.tokenVersion = (existing.tokenVersion ?? 0) + 1;
  }

  const updated = await AdminModel.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: changes },
    { returnDocument: "after" },
  )
    .select(publicFields)
    .lean<Record<string, unknown>>();

  if (!updated) throw new ApiError(404, "Pengguna tidak ditemukan.");

  if (nextRole !== existing.role) {
    await logActivity({
      actor,
      action: "role_change",
      entityType: "admin",
      entityId: id,
      description: `Mengubah role ${existing.email} dari ${existing.role} menjadi ${nextRole}.`,
      metadata: { from: existing.role, to: nextRole },
      ...context,
    });
  }

  if (nextActive !== existing.isActive) {
    await logActivity({
      actor,
      action: "status_change",
      entityType: "admin",
      entityId: id,
      description: `${nextActive ? "Mengaktifkan" : "Menonaktifkan"} akun ${String(updated.email ?? existing.email)}.`,
      metadata: { from: existing.isActive, to: nextActive },
      ...context,
    });
  }

  await logActivity({
    actor,
    action: "update",
    entityType: "admin",
    entityId: id,
    description: `Memperbarui pengguna ${String(updated.email ?? existing.email)}.`,
    metadata: { fields: Object.keys(changes).filter((field) => field !== "tokenVersion") },
    ...context,
  });

  return serializeAdmin(updated);
}

export interface ResetLinkResult {
  url: string;
  expiresAt: string;
}

export async function createAdminResetLink(
  id: string,
  actor: CurrentUser,
  context?: AuditContext,
): Promise<ResetLinkResult> {
  assertSuperAdmin(actor);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "ID pengguna tidak valid.");
  }

  const existing = await AdminModel.findOne({ _id: id, deletedAt: null }).lean<AdminDoc>();
  if (!existing) throw new ApiError(404, "Pengguna tidak ditemukan.");

  assertCanManage(actor, existing.role);

  if (!existing.isActive) {
    throw new ApiError(400, "Aktifkan kembali akun sebelum membuat tautan reset.");
  }

  const { token, hash, expiresAt } = createPasswordResetToken();

  await AdminModel.updateOne(
    { _id: id },
    { $set: { resetTokenHash: hash, resetTokenExpiresAt: expiresAt } },
  );

  await logActivity({
    actor,
    action: "password_reset_request",
    entityType: "admin",
    entityId: id,
    description: `Membuat tautan reset kata sandi untuk ${existing.email}.`,
    metadata: { email: existing.email, issuedBy: "admin" },
    ...context,
  });

  return {
    url: `${siteUrl}/admin/reset-password?token=${token}`,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function deleteAdminUser(
  id: string,
  actor: CurrentUser,
  context?: AuditContext,
): Promise<{ id: string }> {
  assertSuperAdmin(actor);
  await connectToDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "ID pengguna tidak valid.");
  }

  const existing = await AdminModel.findOne({ _id: id, deletedAt: null }).lean<AdminDoc>();
  if (!existing) throw new ApiError(404, "Pengguna tidak ditemukan.");

  if (existing.role === "super_admin") {
    throw new ApiError(403, "Akun Super Admin tidak dapat dihapus.");
  }

  if (actor.id === id) {
    throw new ApiError(400, "Anda tidak dapat menghapus akun sendiri.");
  }

  const others = await countActiveSuperAdmins();
  if (others < 1) {
    throw new ApiError(
      409,
      "Harus ada minimal satu Super Admin aktif sebelum akun lain dihapus.",
    );
  }

  await AdminModel.deleteOne({ _id: id, deletedAt: null });

  await logActivity({
    actor,
    action: "delete",
    entityType: "admin",
    entityId: id,
    description: `Menghapus pengguna ${existing.email}.`,
    metadata: { email: existing.email, role: existing.role, name: existing.name },
    ...context,
  });

  return { id };
}
