import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { canAccessModule } from "@/lib/admin/module-permissions";
import { getLeadershipPageEditorData } from "@/lib/admin/page-service";
import { listPeriodOptions } from "@/lib/admin/period-service";
import { LeadershipPageEditor } from "@/components/admin/pages/LeadershipPageEditor";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Halaman Pengurus",
};

export default async function AdminLeadershipPage() {
  const user = await requirePermission("pages.manage");
  const [data, periods] = await Promise.all([
    getLeadershipPageEditorData(),
    listPeriodOptions(),
  ]);

  if (!data) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] leading-relaxed text-amber-800">
        Halaman Pengurus belum tersedia di database. Pastikan halaman dengan slug
        <code className="mx-1 rounded bg-white/70 px-1">pengurus</code>
        sudah di-seed, lalu muat ulang halaman ini.
      </div>
    );
  }

  return (
    <LeadershipPageEditor
      pageId={data.id}
      initialContent={data.content}
      initialStatus={data.status}
      publishedAt={data.publishedAt}
      periods={periods.map((period) => ({
        id: period.id,
        label: period.label,
        active: period.active,
        leaderCount: period.leaderCount,
      }))}
      canEdit={canAccessModule(user.role, "halaman", "update")}
      canPublish={
        can(user.role, "content.publish") &&
        canAccessModule(user.role, "halaman", "publish")
      }
    />
  );
}
