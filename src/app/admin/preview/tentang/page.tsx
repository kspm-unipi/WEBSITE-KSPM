import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Eye } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { getAboutPageEditorData } from "@/lib/admin/page-service";
import { siteSettings } from "@/lib/cms/public";
import { PageHero } from "@/components/ui/PageHero";
import { BannerSlot } from "@/components/banners/BannerSlot";
import { AboutSections } from "@/components/site/AboutSections";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pratinjau Halaman Tentang",
  robots: { index: false, follow: false },
};

export default async function AdminAboutPreviewPage() {
  await requirePermission("pages.manage");

  const [data, settings] = await Promise.all([getAboutPageEditorData(), siteSettings()]);

  if (!data) {
    return (
      <div className="grid min-h-screen place-items-center bg-mist p-6">
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-800">
          Halaman Tentang belum tersedia di database.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-navy-950 px-4 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-navy-950">
            <Eye className="h-3 w-3" />
            Pratinjau draft
          </span>
          <p className="text-[11.5px] font-semibold">Halaman Tentang</p>
          <p className="text-[10px] text-white/50">{data.route}</p>
        </div>
        <div className="flex items-center gap-3 text-[10.5px] font-semibold">
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-white/70">
            {data.status}
          </span>
          <Link
            href="/admin/halaman-tentang"
            className="inline-flex items-center gap-1 text-white/75 transition hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" />
            Kembali ke editor
          </Link>
          <a
            href="/tentang"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-gold-300 transition hover:text-gold-200"
          >
            <ExternalLink className="h-3 w-3" />
            Buka publik
          </a>
        </div>
      </div>

      <PageHero
        intro={data.content.intro}
        backgroundImage={data.content.intro.image || undefined}
        backgroundAlt={data.content.intro.imageAlt}
        subtitle={data.content.intro.subtitle}
        caption={data.content.intro.imageCaption}
        cta={data.content.intro.cta}
        icon={data.content.intro.icon}
      />
      <BannerSlot placement="page" pageSlug="tentang" />
      <AboutSections content={data.content} settings={settings} />
    </div>
  );
}
