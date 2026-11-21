import { ApiError } from "@/lib/auth/api";
import { can, type Permission } from "@/lib/auth/permissions";
import type { AdminRole } from "@/lib/validation/common";

export type ModuleAction = "read" | "create" | "update" | "delete" | "publish";

const defaultPermissions: Record<ModuleAction, Permission> = {
  read: "content.read",
  create: "content.create",
  update: "content.update",
  delete: "content.delete",
  publish: "content.publish",
};

const modulePermissions: Record<string, Record<ModuleAction, Permission>> = {
  halaman: {
    read: "pages.manage",
    create: "pages.manage",
    update: "pages.manage",
    delete: "pages.manage",
    publish: "pages.manage",
  },
  navigasi: {
    read: "navigation.manage",
    create: "navigation.manage",
    update: "navigation.manage",
    delete: "navigation.manage",
    publish: "navigation.manage",
  },
};

export function permissionForModule(key: string, action: ModuleAction): Permission {
  return modulePermissions[key]?.[action] ?? defaultPermissions[action];
}

export function canAccessModule(role: AdminRole, key: string, action: ModuleAction): boolean {
  return can(role, permissionForModule(key, action));
}

export function assertModulePermission(
  role: AdminRole,
  key: string,
  action: ModuleAction,
): void {
  if (!canAccessModule(role, key, action)) {
    throw new ApiError(
      403,
      key === "halaman" || key === "navigasi"
        ? "Anda tidak memiliki izin mengelola modul ini."
        : "Anda tidak memiliki izin untuk tindakan ini.",
    );
  }
}
