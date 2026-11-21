import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { getSettingsAdmin } from "@/lib/admin/settings-service";
import { SettingsManager } from "@/components/admin/settings/SettingsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage");
  const initial = await getSettingsAdmin();

  return <SettingsManager initial={initial} />;
}
