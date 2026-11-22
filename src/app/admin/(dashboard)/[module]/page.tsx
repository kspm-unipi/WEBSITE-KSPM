import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { getModuleMeta } from "@/lib/admin/content-meta";
import { canAccessModule, permissionForModule } from "@/lib/admin/module-permissions";
import { listContent } from "@/lib/admin/content-service";
import { listPeriodOptions } from "@/lib/admin/period-service";
import { ContentTable } from "@/components/admin/content/ContentTable";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ module: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { module } = await params;
  const meta = getModuleMeta(module);
  return { title: meta?.label ?? "Konten" };
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminModuleListPage({ params, searchParams }: PageProps) {
  const { module } = await params;
  const meta = getModuleMeta(module);

  if (!meta) notFound();

  const user = await requirePermission(permissionForModule(module, "read"));
  const rawQuery = await searchParams;

  if (module === "navigasi") {
    const existing = await listContent("navigasi", { perPage: "5" });
    const firstItem = existing.items[0];
    if (firstItem) redirect(`/admin/navigasi/${firstItem.id}`);
  }

  const list = await listContent(module, {
    q: first(rawQuery.q),
    status: first(rawQuery.status),
    category: first(rawQuery.category),
    period: first(rawQuery.period),
    sort: first(rawQuery.sort),
    order: first(rawQuery.order),
    page: first(rawQuery.page),
    perPage: first(rawQuery.perPage),
  });

  const categoryField = meta.fields.find((field) => field.name === meta.categoryField);
  const periodOptions =
    module === "pengurus"
      ? (await listPeriodOptions()).map((period) => period.label)
      : undefined;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-royal-600">
          Manajemen konten
        </p>
        <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-navy-950">
          {meta.label}
        </h1>
        <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-slate-500">
          {meta.description}
        </p>
        {module === "pengurus" ? (
          <Link
            href="/admin/periode"
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-2 text-[11px] font-semibold text-navy-800 transition hover:border-royal-300 hover:text-royal-700"
          >
            Kelola periode kepengurusan
          </Link>
        ) : null}
      </div>

      <ContentTable
        moduleKey={meta.key}
        moduleLabel={meta.label}
        rows={list.items}
        total={list.total}
        page={list.page}
        pageCount={list.pageCount}
        perPage={list.perPage}
        query={{
          q: first(rawQuery.q) ?? "",
          status: first(rawQuery.status) ?? "all",
          category: first(rawQuery.category) ?? "",
          period: first(rawQuery.period) ?? "",
          sort: first(rawQuery.sort) ?? "updated",
          order: first(rawQuery.order) ?? "desc",
        }}
        categoryOptions={categoryField?.datalist}
        periodOptions={periodOptions}
        can={{
          create: canAccessModule(user.role, module, "create"),
          update: canAccessModule(user.role, module, "update"),
          delete: canAccessModule(user.role, module, "delete"),
          publish: canAccessModule(user.role, module, "publish"),
        }}
        emptyTitle={`Belum ada ${meta.label.toLowerCase()}`}
      />
    </div>
  );
}
