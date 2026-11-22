import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { BannerSlot } from "@/components/banners/BannerSlot";
import { AboutSections } from "@/components/site/AboutSections";
import { getAboutContent, getPageSeo } from "@/lib/cms";
import { siteSettings } from "@/lib/cms/public";

export async function generateMetadata(): Promise<Metadata> {
  const [content, pageSeo] = await Promise.all([getAboutContent(), getPageSeo("tentang")]);

  return {
    title: pageSeo?.title ? { absolute: pageSeo.title } : "Tentang Kami",
    description: pageSeo?.description ?? content.intro.description,
    alternates: { canonical: "/tentang" },
    ...(pageSeo?.noIndex ? { robots: { index: false, follow: false } } : {}),
    ...(pageSeo?.image ? { openGraph: { images: [{ url: pageSeo.image }] } } : {}),
  };
}

export default async function AboutPage() {
  const [about, settings] = await Promise.all([getAboutContent(), siteSettings()]);

  return (
    <>
      <PageHero
        intro={about.intro}
        backgroundImage={about.intro.image || undefined}
        backgroundAlt={about.intro.imageAlt}
        subtitle={about.intro.subtitle}
        caption={about.intro.imageCaption}
        cta={about.intro.cta}
        icon={about.intro.icon}
      />
      <BannerSlot placement="page" pageSlug="tentang" />
      <AboutSections content={about} settings={settings} />
    </>
  );
}
