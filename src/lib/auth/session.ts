import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { AdminModel, type AdminDoc } from "@/models/Admin";
import type { AdminRole } from "@/lib/validation/common";
import { can, type Permission } from "./permissions";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  avatar: string;
  lastLoginAt: Date | null;
}

/**
 * Membaca ulang admin dari database setiap request agar penonaktifan akun,
 * perubahan role, dan reset password langsung berlaku pada sesi berjalan.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  const id = session?.user?.id;

  if (!id) return null;

  try {
    await connectToDatabase();

    const doc = await AdminModel.findOne({
      _id: id,
      deletedAt: null,
      isActive: true,
      status: "published",
    }).lean<AdminDoc>();

    if (!doc) return null;
    if ((doc.tokenVersion ?? 0) !== (session.user.tokenVersion ?? 0)) return null;

    return {
      id: String(doc._id),
      name: doc.name,
      email: doc.email,
      role: doc.role,
      avatar: doc.avatar ?? "",
      lastLoginAt: doc.lastLoginAt ?? null,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requirePermission(
  permission: Permission,
): Promise<CurrentUser> {
  const user = await requireUser();

  if (!can(user.role, permission)) {
    redirect("/admin?denied=1");
  }

  return user;
}
