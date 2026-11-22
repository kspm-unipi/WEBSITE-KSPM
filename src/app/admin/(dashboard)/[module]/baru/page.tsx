import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { getModuleMeta } from "@/lib/admin/content-meta";
import { canAccessModule, permissionForModule } from "@/lib/admin/module-permissions";
import { listContent } from "@/lib/admin/content-service";
import { listPeriodOptions } from "@/lib/admin/period-service";
import { ContentEditor } from "@/components/admin/content/ContentEditor";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ module: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { module } = await params;
  const meta = getModuleMeta(module);
  return { title: meta ? `${meta.singular} baru` : "Konten baru" };
}

export default async function AdminModuleCreatePage({ params }: PageProps) {
  const { module } = await params;
  const meta = getModuleMeta(module);

  if (!meta) notFound();

  const user = await requirePermission(permissionForModule(module, "create"));

  if (module === "navigasi") {
    const existing = await listContent("navigasi", { perPage: "5" });
    const firstItem = existing.items[0];
    if (firstItem) redirect(`/admin/navigasi/${firstItem.id}`);
  }

  const fieldOptions =
    module === "pengurus"
      ? {
          period: (await listPeriodOptions({ activeOnly: true })).map((period) => ({
            value: period.label,
            label: period.label,
          })),
        }
      : undefined;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
          {meta.label}
        </p>
        <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
          {meta.singular} baru
        </h1>
        <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
          Isi data berikut. Konten akan tersimpan sebagai draft dan dapat diajukan untuk review.
        </p>
      </div>

      <ContentEditor
        moduleKey={meta.key}
        fieldOptions={fieldOptions}
        can={{
          update: canAccessModule(user.role, module, "create"),
          publish: canAccessModule(user.role, module, "publish"),
          delete: false,
          restore: false,
        }}
      />
    </div>
  );
}
