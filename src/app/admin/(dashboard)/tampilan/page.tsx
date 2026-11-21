import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { getThemeAdmin } from "@/lib/admin/theme-service";
import { ThemeManager } from "@/components/admin/theme/ThemeManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tampilan",
};

export default async function AdminThemePage() {
  await requirePermission("theme.manage");
  const theme = await getThemeAdmin();

  return <ThemeManager initial={theme} />;
}
