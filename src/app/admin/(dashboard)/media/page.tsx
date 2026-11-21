import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { listMediaAdmin } from "@/lib/admin/media-service";
import { MediaManager } from "@/components/admin/media/MediaManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Media",
};

export default async function AdminMediaPage() {
  const user = await requirePermission("media.read");
  const initial = await listMediaAdmin({ perPage: 24 });

  return (
    <MediaManager
      initial={initial}
      can={{
        upload: can(user.role, "media.upload"),
        update: can(user.role, "media.update"),
        delete: can(user.role, "media.delete"),
      }}
    />
  );
}
