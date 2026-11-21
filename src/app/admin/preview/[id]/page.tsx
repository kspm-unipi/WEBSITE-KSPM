import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Eye } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { getPageDetail, listPageSections } from "@/lib/admin/page-service";
import { CustomPageSections } from "@/components/site/CustomPageSections";
import type { PublicPageSection } from "@/lib/cms/pages";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pratinjau builder",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminPreviewPage({ params }: PageProps) {
  await requirePermission("pages.manage");

  const { id } = await params;
  const page = await getPageDetail(id).catch(() => null);
  if (!page) notFound();

  const rows = await listPageSections(id);
  const sections: PublicPageSection[] = rows.map((row) => ({
    id: row.id,
    key: row.key,
    type: row.type,
    title: row.title,
    content: row.content,
    design: row.design,
    order: row.order,
  }));

  return (
    <div className="min-h-screen bg-white">
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-navy-950 px-4 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-navy-950">
            <Eye className="h-3 w-3" />
            Pratinjau draft
          </span>
          <p className="text-[11.5px] font-semibold">{page.title}</p>
          <p className="text-[10px] text-white/50">{page.route}</p>
        </div>
        <div className="flex items-center gap-3 text-[10.5px] font-semibold">
          <Link
            href={`/admin/halaman/${page.id}/seksi`}
            className="inline-flex items-center gap-1 text-white/75 transition hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" />
            Kembali ke builder
          </Link>
          <a
            href={page.route}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-gold-300 transition hover:text-gold-200"
          >
            <ExternalLink className="h-3 w-3" />
            Buka publik
          </a>
        </div>
      </div>
      <CustomPageSections sections={sections} />
    </div>
  );
}
