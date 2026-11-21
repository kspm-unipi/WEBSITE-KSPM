import type { Metadata } from "next";
import { Info } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { BannerSlot } from "@/components/banners/BannerSlot";
import { ProgramExplorer } from "@/components/programs/ProgramExplorer";
import { PageCta } from "@/components/ui/PageCta";
import { Reveal } from "@/components/ui/Reveal";
import { getPageSeo, getPrograms, getProgramsPage } from "@/lib/cms";
import { siteSettings } from "@/lib/cms/public";

export async function generateMetadata(): Promise<Metadata> {
  const [content, pageSeo] = await Promise.all([getProgramsPage(), getPageSeo("program-kerja")]);

  return {
    title: pageSeo?.title ? { absolute: pageSeo.title } : "Program Kerja",
    description: pageSeo?.description ?? content.intro.description,
    alternates: { canonical: "/program-kerja" },
    ...(pageSeo?.noIndex ? { robots: { index: false, follow: false } } : {}),
    ...(pageSeo?.image ? { openGraph: { images: [{ url: pageSeo.image }] } } : {}),
  };
}

export default async function ProgramsPage() {
  const [programs, programsPage, settings] = await Promise.all([
    getPrograms(),
    getProgramsPage(),
    siteSettings(),
  ]);

  const categories = Array.from(
    new Set(programs.filter((program) => program.visible).map((program) => program.category)),
  );

  return (
    <>
      <PageHero intro={programsPage.intro}>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
              <span
                key={category}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/60"
              >
                {category}
              </span>
            ))}
        </div>
      </PageHero>
      <BannerSlot placement="page" pageSlug="program-kerja" />

      <section className="bg-white py-16 sm:py-20">
        <div className="container-x">
          <Reveal>
            <ProgramExplorer programs={programs} labels={settings.labels} />
          </Reveal>

          <Reveal className="mt-10">
            <div className="flex items-start gap-3 rounded-2xl border border-royal-100 bg-royal-50/60 p-5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-royal-700 shadow-sm">
                <Info className="h-4 w-4" />
              </span>
              <p className="text-[12.5px] leading-relaxed text-navy-800">
                {programsPage.note}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <PageCta />
    </>
  );
}
