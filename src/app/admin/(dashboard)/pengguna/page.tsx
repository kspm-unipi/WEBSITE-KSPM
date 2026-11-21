import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { listAdmins } from "@/lib/admin/user-service";
import { UserManager } from "@/components/admin/users/UserManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pengguna",
};

export default async function AdminUsersPage() {
  const user = await requirePermission("users.manage");
  const initial = await listAdmins({});

  return (
    <UserManager
      initial={initial}
      currentUserId={user.id}
      canManageSuperAdmin={user.role === "super_admin"}
    />
  );
}
