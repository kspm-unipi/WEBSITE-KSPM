import { siteSettings } from "@/lib/cms/public";
import { resolveHeroContent } from "@/lib/hero-content";
import type { SectionDesign } from "@/lib/section-design";
import { HeroSection } from "./HeroSection";

export async function Hero({
  content,
  design,
}: {
  content?: unknown;
  design?: SectionDesign;
}) {
  const settings = await siteSettings();
  const resolved = resolveHeroContent(content, settings.hero);

  return (
    <HeroSection
      content={resolved}
      organizationName={settings.organizationName}
      period={settings.period}
      tagline={settings.tagline}
      stats={settings.stats}
      design={design}
    />
  );
}
