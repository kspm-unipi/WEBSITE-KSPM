import "server-only";
import type { Article } from "@content/types";
import {
  articles as fallbackArticles,
  publishedArticles as fallbackPublished,
} from "@content/03-ARTICLES/articles";
import { getArticleMarkdown as getFallbackMarkdown } from "../article-content";
import { connectToDatabase } from "../mongodb";
import { hasNoDocuments } from "./fallback";
import { ArticleModel, type ArticleDoc } from "@/models/Article";

function toArticle(doc: ArticleDoc): Article {
  return {
    id: doc.slug,
    slug: doc.slug,
    title: doc.title,
    category: doc.category,
    thumbnail: doc.thumbnail,
    date: doc.date,
    excerpt: doc.excerpt,
    author: doc.author,
    authorRole: doc.authorRole ?? "",
    readMinutes: doc.readMinutes,
    tags: doc.tags ?? [],
    published: doc.status === "published",
    featured: doc.featured,
  };
}

export async function getPublishedArticles(): Promise<Article[]> {
  try {
    await connectToDatabase();
    const docs = await ArticleModel.find({
      deletedAt: null,
      status: "published",
      published: true,
    })
      .sort({ date: -1, publishedAt: -1 })
      .lean<ArticleDoc[]>();

    if (docs.length > 0) return docs.map(toArticle);
    if (!(await hasNoDocuments(ArticleModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackPublished;
}

export async function getArticleBySlug(
  slug: string,
): Promise<Article | undefined> {
  try {
    await connectToDatabase();
    const doc = await ArticleModel.findOne({
      slug,
      deletedAt: null,
      status: "published",
      published: true,
    }).lean<ArticleDoc>();

    if (doc) return toArticle(doc);
    if (!(await hasNoDocuments(ArticleModel))) return undefined;
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackPublished.find((article) => article.slug === slug);
}

export async function getArticleMarkdown(slug: string): Promise<string> {
  try {
    await connectToDatabase();
    const doc = await ArticleModel.findOne({
      slug,
      deletedAt: null,
    })
      .select("content")
      .lean<Pick<ArticleDoc, "content">>();

    if (doc?.content?.trim()) return doc.content;
    if (!(await hasNoDocuments(ArticleModel))) return "";
  } catch {
    // jatuh ke file Markdown
  }

  try {
    return getFallbackMarkdown(slug);
  } catch {
    return "";
  }
}

/** Dipakai halaman admin nanti; mengembalikan seluruh artikel termasuk draf. */
export async function getAllArticles(): Promise<Article[]> {
  try {
    await connectToDatabase();
    const docs = await ArticleModel.find({ deletedAt: null })
      .sort({ date: -1 })
      .lean<ArticleDoc[]>();

    if (docs.length > 0) {
      return docs.map((doc) => ({
        ...toArticle(doc),
        published: doc.published,
      }));
    }
    if (!(await hasNoDocuments(ArticleModel))) return [];
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackArticles;
}
