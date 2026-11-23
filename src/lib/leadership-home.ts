import type { HomeLeadershipContent, SectionIntro } from "@content/types";
import { leadershipHomeSchema } from "./validation/pages";

export const leadershipHomeDefaults = {
  subtitle: "",
  badgeLabel: "PERIODE AKTIF",
  previewCount: 4,
  buttonLabel: "Lihat Semua Pengurus",
  buttonHref: "/pengurus",
} as const;

export interface ResolvedLeadershipHome extends SectionIntro {
  subtitle: string;
  badgeLabel: string;
  previewCount: number;
  buttonLabel: string;
  buttonHref: string;
}

/**
 * Konten section Pengurus bisa berasal dari versi lama yang hanya punya
 * eyebrow/title/description. Field baru diisi nilai bawaan tanpa mengubah data.
 */
export function resolveLeadershipHome(
  content: unknown,
  fallback: HomeLeadershipContent,
): ResolvedLeadershipHome {
  const parsed = leadershipHomeSchema.safeParse(content);
  const source: HomeLeadershipContent = parsed.success ? parsed.data : fallback;
  const count = Number(source.previewCount ?? leadershipHomeDefaults.previewCount);

  return {
    eyebrow: source.eyebrow,
    title: source.title,
    highlight: source.highlight ?? "",
    description: source.description,
    subtitle: (source.subtitle ?? leadershipHomeDefaults.subtitle).trim(),
    badgeLabel:
      source.badgeLabel?.trim() || leadershipHomeDefaults.badgeLabel,
    previewCount: Number.isFinite(count)
      ? Math.min(12, Math.max(1, Math.trunc(count)))
      : leadershipHomeDefaults.previewCount,
    buttonLabel:
      source.buttonLabel?.trim() || leadershipHomeDefaults.buttonLabel,
    buttonHref: source.buttonHref?.trim() || leadershipHomeDefaults.buttonHref,
  };
}
