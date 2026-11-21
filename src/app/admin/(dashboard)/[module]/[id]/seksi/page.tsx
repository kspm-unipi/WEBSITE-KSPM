import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getPageDetail, listPageSections } from "@/lib/admin/page-service";
import { PageBuilder } from "@/components/admin/pages/PageBuilder";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ module: string; id: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { module, id } = await params;
  if (module !== "halaman") return { title: "Website builder" };

  try {
    const page = await getPageDetail(id);
    return { title: `Builder — ${page.title}` };
  } catch {
    return { title: "Website builder" };
  }
}

export default async function PageBuilderPage({ params }: PageProps) {
  const { module, id } = await params;

  if (module !== "halaman") notFound();

  const user = await requirePermission("pages.manage");

  const page = await getPageDetail(id).catch(() => notFound());
  const sections = await listPageSections(id).catch(() => notFound());

  return (
    <PageBuilder
      page={page}
      initialSections={sections}
      canPublishPage={can(user.role, "content.publish")}
      canRestoreRevisions={can(user.role, "revisions.restore")}
    />
  );
}
