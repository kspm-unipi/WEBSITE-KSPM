import type { MetadataRoute } from "next";
import { getPublishedArticles } from "@/lib/cms/articles";
import { getEvents } from "@/lib/cms/events";
import { listCustomPageRoutes } from "@/lib/cms/pages";
import { siteUrl as baseUrl } from "@/lib/site";

export const revalidate = 3600;

const staticRoutes = [
  "",
  "/tentang",
  "/pengurus",
  "/program-kerja",
  "/kegiatan",
  "/artikel",
  "/galeri",
  "/kontak",
  "/bergabung",
];

const reservedRoutes = new Set(["/404", "/admin", "/api"]);

async function publishedPageRoutes(): Promise<string[]> {
  const pages = await listCustomPageRoutes();

  return pages
    .map((page) => page.route.replace(/\/$/, ""))
    .filter(
      (route) =>
        route.startsWith("/") &&
        !reservedRoutes.has(route) &&
        !route.startsWith("/admin/") &&
        !route.startsWith("/api/"),
    );
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, events, pageRoutes] = await Promise.all([
    getPublishedArticles(),
    getEvents(),
    publishedPageRoutes(),
  ]);

  const routes = [...new Set([...staticRoutes, ...pageRoutes])];

  const staticEntries: MetadataRoute.Sitemap = routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? ("daily" as const) : ("weekly" as const),
    priority: route === "" ? 1 : 0.8,
  }));

  const eventEntries = events.map((event) => ({
    url: `${baseUrl}/kegiatan/${event.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const articleEntries = articles.map((article) => ({
    url: `${baseUrl}/artikel/${article.slug}`,
    lastModified: new Date(article.date),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...staticEntries, ...eventEntries, ...articleEntries];
}
