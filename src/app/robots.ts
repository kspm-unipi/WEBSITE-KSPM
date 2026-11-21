import type { MetadataRoute } from "next";
import { getSeo } from "@/lib/cms/settings";
import { siteUrl as baseUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const seo = await getSeo();

  const allow = seo.robots.index;
  const follow = seo.robots.follow;

  return {
    rules: {
      userAgent: "*",
      ...(allow ? { allow: "/" } : { disallow: "/" }),
      ...(follow ? {} : { disallow: "/" }),
    },
    sitemap: allow ? `${baseUrl}/sitemap.xml` : undefined,
    host: baseUrl,
  };
}
