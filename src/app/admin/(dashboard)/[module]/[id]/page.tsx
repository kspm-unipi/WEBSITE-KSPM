import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getModuleMeta } from "@/lib/admin/content-meta";
import { canAccessModule, permissionForModule } from "@/lib/admin/module-permissions";
import { getContentRecord } from "@/lib/admin/content-service";
import { listPeriodOptions } from "@/lib/admin/period-service";
import { ContentEditor } from "@/components/admin/content/ContentEditor";
import type { ContentStatus } from "@/lib/validation/common";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ module: string; id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { module } = await params;
  const meta = getModuleMeta(module);
  return { title: meta ? `Ubah ${meta.singular.toLowerCase()}` : "Ubah konten" };
}

export default async function AdminModuleEditPage({ params }: PageProps) {
  const { module, id } = await params;
  const meta = getModuleMeta(module);

  if (!meta) notFound();

  const user = await requirePermission(permissionForModule(module, "read"));

  const record = await getContentRecord(module, id).catch(() => null);
  if (!record) notFound();

  if (module === "halaman" && record.slug === "tentang") {
    redirect("/admin/halaman-tentang");
  }

  const readOnly = !can(user.role, permissionForModule(module, "update"));

  let fieldOptions: Record<string, { value: string; label: string }[]> | undefined;

  if (module === "pengurus") {
    const options = (await listPeriodOptions()).map((period) => ({
      value: period.label,
      label: period.label,
    }));
    const current = String(record.record.period ?? "").trim();

    if (current && !options.some((option) => option.value === current)) {
      options.unshift({ value: current, label: `${current} (belum terdaftar)` });
    }

    fieldOptions = { period: options };
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
          {meta.label}
        </p>
        <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
          {readOnly ? "Lihat" : "Ubah"} {meta.singular.toLowerCase()}
        </h1>
        <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
          {readOnly
            ? "Role Anda hanya dapat membaca konten ini."
            : "Perubahan tersimpan sebagai revisi baru dan tercatat di log aktivitas."}
        </p>
      </div>

      <ContentEditor
        moduleKey={meta.key}
        recordId={record.id}
        initialValues={record.record}
        fieldOptions={fieldOptions}
        status={record.status as ContentStatus}
        publishedAt={record.publishedAt}
        publicHref={record.publicHref}
        readOnly={readOnly}
        can={{
          update: canAccessModule(user.role, module, "update"),
          publish: canAccessModule(user.role, module, "publish"),
          delete: canAccessModule(user.role, module, "delete"),
          restore: can(user.role, "revisions.restore"),
        }}
      />
    </div>
  );
}
