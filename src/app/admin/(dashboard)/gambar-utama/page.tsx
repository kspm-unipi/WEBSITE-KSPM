import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getKeyImages } from "@/lib/admin/key-images";
import { KeyImageManager } from "@/components/admin/pages/KeyImageManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gambar Utama",
};

export default async function AdminKeyImagesPage() {
  const user = await requirePermission("pages.manage");
  const images = await getKeyImages();

  return <KeyImageManager initial={images} canPublish={can(user.role, "content.publish")} />;
}
