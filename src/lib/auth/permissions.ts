import type { AdminRole } from "@/lib/validation/common";

export const permissions = [
  "dashboard.view",
  "content.read",
  "content.create",
  "content.update",
  "content.delete",
  "content.publish",
  "content.review",
  "revisions.restore",
  "media.read",
  "media.upload",
  "media.update",
  "media.delete",
  "pages.manage",
  "settings.manage",
  "navigation.manage",
  "theme.manage",
  "users.manage",
  "activity.read",
  "integrations.manage",
] as const;

export type Permission = (typeof permissions)[number];

const editorPermissions: Permission[] = [
  "dashboard.view",
  "content.read",
  "content.create",
  "content.update",
  "content.review",
  "media.read",
  "media.upload",
  "media.update",
];

const adminPermissions: Permission[] = [
  ...editorPermissions,
  "content.delete",
  "content.publish",
  "revisions.restore",
  "media.delete",
  "pages.manage",
  "settings.manage",
  "navigation.manage",
  "theme.manage",
  "activity.read",
];

const rolePermissions: Record<AdminRole, ReadonlySet<Permission>> = {
  super_admin: new Set(permissions),
  admin: new Set(adminPermissions),
  editor: new Set(editorPermissions),
  viewer: new Set<Permission>(["dashboard.view", "content.read", "media.read"]),
};

export function can(role: AdminRole, permission: Permission): boolean {
  return rolePermissions[role]?.has(permission) ?? false;
}

export function permissionsForRole(role: AdminRole): Permission[] {
  const allowed = rolePermissions[role];
  if (!allowed) return [];
  return permissions.filter((permission) => allowed.has(permission));
}

export const roleLabels: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

export const roleDescriptions: Record<AdminRole, string> = {
  super_admin: "Akses penuh termasuk pengelolaan pengguna dan konfigurasi.",
  admin: "Mengelola seluruh konten, media, halaman, dan pengaturan.",
  editor: "Membuat dan menyunting konten, lalu mengirim untuk review.",
  viewer: "Hanya membaca dashboard dan data yang diizinkan.",
};
