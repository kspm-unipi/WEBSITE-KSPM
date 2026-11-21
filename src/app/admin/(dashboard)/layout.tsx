import type { Metadata } from "next";
import { permissionsForRole } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { getPendingReviewCount } from "@/lib/cms/dashboard";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Dashboard",
    template: "%s | Dashboard KSPM UNIPI",
  },
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  const pendingReviews = await getPendingReviewCount().catch(() => 0);

  return (
    <AdminShell
      user={{
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      }}
      permissions={permissionsForRole(user.role)}
      pendingReviews={pendingReviews}
    >
      {children}
    </AdminShell>
  );
}
