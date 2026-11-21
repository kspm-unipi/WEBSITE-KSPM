import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { getActivitySummary, listActivity, type ActivityList } from "@/lib/admin/activity-service";
import { ActivityLogManager } from "@/components/admin/activity/ActivityLogManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Aktivitas",
};

const emptyList: ActivityList = {
  items: [],
  total: 0,
  page: 1,
  perPage: 30,
  pageCount: 1,
  entityTypes: [],
};

const emptySummary = { today: 0, last7Days: 0, activeActors: 0, failedLogins: 0 };

export default async function AdminActivityPage() {
  await requirePermission("activity.read");

  let initial = emptyList;
  let summary = emptySummary;
  let error = "";

  try {
    [initial, summary] = await Promise.all([listActivity({}), getActivitySummary()]);
  } catch {
    error =
      "Log aktivitas belum dapat dimuat. Periksa koneksi MongoDB Atlas lalu muat ulang halaman.";
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[12px] text-red-800"
        >
          {error}
        </div>
      ) : null}
      <ActivityLogManager initial={initial} summary={summary} />
    </div>
  );
}
