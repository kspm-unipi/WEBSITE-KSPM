"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ChevronLeft, ChevronRight, Clock, Loader2, Search } from "lucide-react";
import type { Article, ArticlesPage, SiteSettings } from "@content/types";
import { formatDateShort, getInitials } from "@/lib/format";
import { ArticleCard } from "@/components/cards/ArticleCard";
import { FilterTabs } from "@/components/ui/FilterTabs";

interface ArticleExplorerProps {
  articles: Article[];
  page: ArticlesPage;
  labels: SiteSettings["labels"];
  filter: string;
  tag: string | null;
  query: string;
  currentPage: number;
}

const PAGE_SIZE = 9;

export function ArticleExplorer({
  articles,
  page,
  labels,
  filter,
  tag,
  query,
  currentPage,
}: ArticleExplorerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(query);

  useEffect(() => setSearchInput(query), [query]);

  const navigate = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams();
    const next = {
      kategori: filter === "Semua" ? null : filter,
      tag,
      q: query || null,
      page: currentPage > 1 ? String(currentPage) : null,
      ...updates,
    };

    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
    }

    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/artikel?${qs}` : "/artikel", { scroll: false });
    });
  };

  const sorted = [...articles].sort((a, b) => b.date.localeCompare(a.date));
  const categories = [
    "Semua",
    ...Array.from(new Set(sorted.map((article) => article.category))),
  ];
  const allTags = Array.from(
    new Set(sorted.flatMap((article) => article.tags ?? [])),
  ).sort((a, b) => a.localeCompare(b, "id"));

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = sorted.filter((article) => {
    if (filter !== "Semua" && article.category !== filter) return false;
    if (tag && !(article.tags ?? []).includes(tag)) return false;
    if (normalizedQuery) {
      const haystack = [
        article.title,
        article.excerpt,
        article.category,
        article.author,
        ...(article.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const showFeatured =
    filter === "Semua" && !tag && !normalizedQuery && currentPage === 1;
  const featured = showFeatured
    ? filtered.find((article) => article.featured) ?? filtered[0]
    : null;

  const rest = featured
    ? filtered.filter((article) => article.id !== featured.id)
    : filtered;

  const totalPages = Math.max(1, Math.ceil(rest.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = rest.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className={isPending ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <div className="mb-8 space-y-4">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            navigate({ q: searchInput.trim() || null, page: null });
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <label htmlFor="article-search" className="sr-only">
            Cari artikel
          </label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="article-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari artikel, kategori, atau penulis..."
              className="w-full rounded-full border border-navy-200 bg-white py-3 pl-11 pr-4 text-[13.5px] text-navy-950 outline-none transition placeholder:text-slate-400 focus:border-royal-400 focus:ring-2 focus:ring-royal-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-navy-950 px-6 py-3 text-[12.5px] font-bold text-white transition hover:bg-royal-800"
          >
            {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Cari
          </button>
          {normalizedQuery ? (
            <button
              type="button"
              onClick={() => navigate({ q: null, page: null })}
              className="rounded-full border border-navy-200 px-5 py-3 text-[12.5px] font-semibold text-navy-700 transition hover:border-royal-300 hover:text-royal-700"
            >
              Hapus pencarian
            </button>
          ) : null}
        </form>

        <FilterTabs
          options={categories}
          value={filter}
          onChange={(value) =>
            navigate({ kategori: value === "Semua" ? null : value, page: null })
          }
          label="Filter kategori artikel"
        />

        {allTags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Tag
            </span>
            <button
              type="button"
              onClick={() => navigate({ tag: null, page: null })}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                tag === null
                  ? "bg-navy-950 text-white"
                  : "border border-navy-200 text-navy-700 hover:border-royal-300 hover:text-royal-700"
              }`}
            >
              Semua tag
            </button>
            {allTags.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() =>
                  navigate({ tag: tag === item ? null : item, page: null })
                }
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  tag === item
                    ? "bg-royal-600 text-white"
                    : "border border-navy-200 text-navy-700 hover:border-royal-300 hover:text-royal-700"
                }`}
              >
                #{item}
              </button>
            ))}
          </div>
        ) : null}

        {normalizedQuery ? (
          <p className="text-[12px] text-slate-500">
            {filtered.length} hasil untuk{" "}
            <span className="font-semibold text-navy-800">“{query}”</span>
          </p>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-navy-200 bg-white p-8 text-center text-sm text-slate-500">
          {normalizedQuery
            ? "Tidak ada artikel yang cocok dengan pencarian Anda."
            : page.emptyText}
        </p>
      ) : (
        <div className="space-y-8">
          {featured ? (
            <Link
              href={`/artikel/${featured.slug}`}
              className="group grid overflow-hidden rounded-[2rem] border border-navy-100 bg-white shadow-[0_24px_60px_-45px_rgba(10,27,58,0.6)] transition hover:border-royal-200 hover:shadow-card lg:grid-cols-[1.05fr_0.95fr]"
            >
              <div className="relative aspect-[16/10] overflow-hidden lg:aspect-auto lg:min-h-[360px]">
                <Image
                  src={featured.thumbnail}
                  alt={`Ilustrasi artikel ${featured.title}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-cover transition duration-700 group-hover:scale-[1.03]"
                />
                <span className="absolute left-5 top-5 rounded-full bg-gold-400 px-3 py-1.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-navy-950">
                  {page.featuredLabel}
                </span>
              </div>

              <div className="flex flex-col justify-center p-6 sm:p-9">
                <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-medium text-slate-500">
                  <span className="rounded-full bg-royal-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-royal-700">
                    {featured.category}
                  </span>
                  <span>{formatDateShort(featured.date)}</span>
                  <span className="h-1 w-1 rounded-full bg-navy-200" />
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {featured.readMinutes} menit baca
                  </span>
                </div>

                <h2 className="mt-4 text-balance font-display text-2xl font-semibold leading-snug text-navy-950 transition-colors group-hover:text-royal-700 sm:text-3xl">
                  {featured.title}
                </h2>
                <p className="mt-3 line-clamp-3 text-[14px] leading-relaxed text-slate-600">
                  {featured.excerpt}
                </p>

                <div className="mt-6 flex items-center justify-between border-t border-navy-100 pt-5">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-950 text-[10px] font-bold text-gold-300">
                      {getInitials(featured.author)}
                    </span>
                    <div>
                      <p className="text-[12.5px] font-semibold text-navy-900">
                        {featured.author}
                      </p>
                      <p className="text-[10.5px] text-slate-500">{featured.authorRole}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12px] font-bold text-royal-700">
                    {labels.readMore}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ) : null}

          {paginated.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {paginated.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          ) : null}

          {totalPages > 1 ? (
            <nav
              aria-label="Navigasi halaman artikel"
              className="flex flex-wrap items-center justify-center gap-1.5 pt-2"
            >
              <button
                type="button"
                onClick={() => navigate({ page: safePage - 1 > 1 ? String(safePage - 1) : null })}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 rounded-full border border-navy-200 px-4 py-2 text-[12px] font-semibold text-navy-700 transition enabled:hover:border-royal-300 enabled:hover:text-royal-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (number) => (
                  <button
                    key={number}
                    type="button"
                    onClick={() =>
                      navigate({ page: number > 1 ? String(number) : null })
                    }
                    aria-current={number === safePage ? "page" : undefined}
                    className={`h-9 w-9 rounded-full text-[12px] font-bold transition ${
                      number === safePage
                        ? "bg-navy-950 text-white"
                        : "border border-navy-200 text-navy-700 hover:border-royal-300 hover:text-royal-700"
                    }`}
                  >
                    {number}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() =>
                  navigate({ page: safePage + 1 > 1 ? String(safePage + 1) : null })
                }
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 rounded-full border border-navy-200 px-4 py-2 text-[12px] font-semibold text-navy-700 transition enabled:hover:border-royal-300 enabled:hover:text-royal-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </nav>
          ) : null}
        </div>
      )}
    </div>
  );
}
