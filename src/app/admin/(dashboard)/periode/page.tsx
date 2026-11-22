import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { listLeadershipPeriods } from "@/lib/admin/period-service";
import { PeriodManager } from "@/components/admin/periods/PeriodManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Periode Kepengurusan",
};

export default async function AdminPeriodsPage() {
  const user = await requirePermission("content.read");
  const initial = await listLeadershipPeriods({ page: "1", perPage: "10" });

  return (
    <PeriodManager
      initial={initial}
      can={{
        create: can(user.role, "content.create"),
        update: can(user.role, "content.update"),
        delete: can(user.role, "content.delete"),
      }}
    />
  );
}
