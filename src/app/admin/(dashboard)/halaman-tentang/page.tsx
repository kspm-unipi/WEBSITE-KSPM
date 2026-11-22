import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { canAccessModule } from "@/lib/admin/module-permissions";
import { getAboutPageEditorData } from "@/lib/admin/page-service";
import { AboutPageEditor } from "@/components/admin/pages/AboutPageEditor";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Halaman Tentang",
};

export default async function AdminAboutPage() {
  const user = await requirePermission("pages.manage");
  const data = await getAboutPageEditorData();

  if (!data) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] leading-relaxed text-amber-800">
        Halaman Tentang belum tersedia di database. Pastikan halaman dengan slug
        <code className="mx-1 rounded bg-white/70 px-1">tentang</code>
        sudah di-seed, lalu muat ulang halaman ini.
      </div>
    );
  }

  return (
    <AboutPageEditor
      pageId={data.id}
      initialContent={data.content}
      initialStatus={data.status}
      publishedAt={data.publishedAt}
      canEdit={canAccessModule(user.role, "halaman", "update")}
      canPublish={
        can(user.role, "content.publish") &&
        canAccessModule(user.role, "halaman", "publish")
      }
    />
  );
}
