import type { z } from "zod";
import type { Stat, SiteSettings } from "@content/types";
import { heroContentSchema } from "./validation/pages.ts";

export type HeroContentRaw = z.infer<typeof heroContentSchema>;

/** Konten hero yang sudah dipadukan dengan fallback pengaturan situs. */
export interface ResolvedHeroContent extends HeroContentRaw {
  background: string;
  image: string;
  eyebrow: string;
  description: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
}

export interface PortfolioRow {
  ticker: string;
  value: string;
}

export function resolveHeroContent(
  content: unknown,
  fallback: SiteSettings["hero"],
): ResolvedHeroContent {
  const base: ResolvedHeroContent = {
    ...fallback,
    background: fallback.background,
    image: fallback.image,
  };
  const parsed = heroContentSchema.safeParse(content);
  if (!parsed.success) return base;

  return {
    ...base,
    ...parsed.data,
    eyebrow: parsed.data.eyebrow || fallback.eyebrow,
    description: parsed.data.description || fallback.description,
    background: parsed.data.background || fallback.background,
    image: parsed.data.image || fallback.image,
    imageAlt: parsed.data.imageAlt || fallback.imageAlt,
    primaryCta: parsed.data.primaryCta.label ? parsed.data.primaryCta : fallback.primaryCta,
    secondaryCta: parsed.data.secondaryCta.label
      ? parsed.data.secondaryCta
      : fallback.secondaryCta,
  };
}

/** Format tiap baris: "nilai|sufiks|label" atau "nilai|label". */
export function parseStatRows(rows: string[] | undefined): Stat[] {
  const stats: Stat[] = [];

  for (const row of rows ?? []) {
    const parts = row.split("|").map((part) => part.trim());
    const value = Number(parts[0]);
    if (!Number.isFinite(value)) continue;

    const hasSuffix = parts.length >= 3;
    const suffix = hasSuffix ? parts[1] : "";
    const label = (hasSuffix ? parts.slice(2) : parts.slice(1)).join(" | ").trim();
    if (!label) continue;

    stats.push({ value, suffix, label });
    if (stats.length >= 6) break;
  }

  return stats;
}

/** Format tiap baris: "TICKER|nilai". */
export function parsePortfolioRows(rows: string[] | undefined): PortfolioRow[] {
  const output: PortfolioRow[] = [];

  for (const row of rows ?? []) {
    const parts = row.split("|").map((part) => part.trim());
    const ticker = parts[0] ?? "";
    const value = parts.slice(1).join(" | ").trim();
    if (!ticker || !value) continue;
    output.push({ ticker, value });
    if (output.length >= 6) break;
  }

  return output;
}
