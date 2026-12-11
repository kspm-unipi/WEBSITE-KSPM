import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { getCloudinaryIntegration } from "@/lib/admin/integration-service";
import { CloudinaryIntegrationManager } from "@/components/admin/settings/CloudinaryIntegrationManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pengaturan Integrasi",
};

export default async function AdminIntegrationsPage() {
  await requirePermission("integrations.manage");
  const initial = await getCloudinaryIntegration();

  return <CloudinaryIntegrationManager initial={initial} />;
}
