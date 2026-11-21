import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CustomPageSections } from "@/components/site/CustomPageSections";
import { getCustomPageByRoute } from "@/lib/cms";

export const revalidate = 300;

type PageProps = { params: Promise<{ slug: string[] }> };

function routeFromSlug(slug: string[]): string {
  return `/${slug.join("/")}`.replace(/\/+$/, "") || "/";
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCustomPageByRoute(routeFromSlug(slug));

  if (!page) return { title: "Halaman tidak ditemukan" };

  const title = page.seo?.title || page.title;
  const description = page.seo?.description || page.description;
  const image = page.seo?.image;

  return {
    title,
    description,
    alternates: { canonical: page.route },
    robots: page.seo?.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      type: "website",
      url: page.route,
      title,
      description,
      images: image ? [{ url: image }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function CustomPage({ params }: PageProps) {
  const { slug } = await params;
  const page = await getCustomPageByRoute(routeFromSlug(slug));

  if (!page) notFound();

  const hasHero = page.sections.some((section) => section.type === "hero");

  return (
    <>
      {!hasHero ? (
        <section className="relative overflow-hidden bg-navy-950 pb-14 pt-28 sm:pt-32">
          <div className="absolute inset-0 bg-grid opacity-40" aria-hidden="true" />
          <div
            className="absolute -right-24 top-0 h-80 w-80 rounded-full bg-royal-600/20 blur-[130px]"
            aria-hidden="true"
          />
          <div className="container-x relative max-w-3xl">
            <p className="eyebrow-light">
              <span className="eyebrow-line" aria-hidden="true" />
              {page.route}
            </p>
            <h1 className="mt-5 text-balance font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-[46px]">
              {page.title}
            </h1>
            {page.description ? (
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/60">
                {page.description}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      <CustomPageSections sections={page.sections} />
    </>
  );
}
