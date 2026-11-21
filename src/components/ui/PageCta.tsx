import { siteSettings } from "@/lib/cms/public";
import { CtaBlock } from "@/components/site/HomeBlocks";

interface PageCtaProps {
  className?: string;
}

export async function PageCta({ className }: PageCtaProps) {
  const settings = await siteSettings();

  return (
    <CtaBlock
      cta={settings.cta}
      labels={settings.labels}
      whatsapp={settings.whatsapp}
      className={className}
    />
  );
}
