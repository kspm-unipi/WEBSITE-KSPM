import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { BannerSlot } from "@/components/banners/BannerSlot";
import { ArticleExplorer } from "@/components/articles/ArticleExplorer";
import { PageCta } from "@/components/ui/PageCta";
import { Reveal } from "@/components/ui/Reveal";
import { getArticlesPage, getPageSeo, getPublishedArticles } from "@/lib/cms";
import { siteSettings } from "@/lib/cms/public";

export async function generateMetadata(): Promise<Metadata> {
  const [content, pageSeo] = await Promise.all([getArticlesPage(), getPageSeo("artikel")]);

  return {
    title: pageSeo?.title ? { absolute: pageSeo.title } : "Artikel",
    description: pageSeo?.description ?? content.intro.description,
    alternates: { canonical: "/artikel" },
    ...(pageSeo?.noIndex ? { robots: { index: false, follow: false } } : {}),
    ...(pageSeo?.image ? { openGraph: { images: [{ url: pageSeo.image }] } } : {}),
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [publishedArticles, articlesPage, settings, params] = await Promise.all([
    getPublishedArticles(),
    getArticlesPage(),
    siteSettings(),
    searchParams,
  ]);

  const query = (first(params.q) ?? "").trim().slice(0, 120);
  const requestedCategory = (first(params.kategori) ?? "").trim();
  const categories = new Set(publishedArticles.map((article) => article.category));
  const filter =
    requestedCategory && categories.has(requestedCategory) ? requestedCategory : "Semua";
  const tag = (first(params.tag) ?? "").trim() || null;
  const parsedPage = Number.parseInt(first(params.page) ?? "1", 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return (
    <>
      <PageHero intro={articlesPage.intro} />
      <BannerSlot placement="page" pageSlug="artikel" />

      <section className="bg-white py-16 sm:py-20">
        <div className="container-x">
          <Reveal>
            <ArticleExplorer
              articles={publishedArticles}
              page={articlesPage}
              labels={settings.labels}
              filter={filter}
              tag={tag}
              query={query}
              currentPage={currentPage}
            />
          </Reveal>
        </div>
      </section>

      <PageCta />
    </>
  );
}
