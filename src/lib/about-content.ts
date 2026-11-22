import type { AboutContent, AboutSectionKey } from "@content/types";

export type { AboutSectionKey };

export const aboutSectionKeys = [
  "story",
  "visionMission",
  "direction",
  "values",
  "timeline",
  "cta",
] as const satisfies readonly AboutSectionKey[];

export const aboutSectionLabels: Record<AboutSectionKey, string> = {
  story: "Cerita Kami",
  visionMission: "Visi & Misi",
  direction: "Arah & Tujuan",
  values: "Nilai Organisasi",
  timeline: "Sejarah, Perjalanan & Kutipan",
  cta: "Ajakan Bergabung",
};

const defaultSectionOrder: AboutSectionKey[] = [...aboutSectionKeys];

export function normalizeAboutSectionOrder(
  order: readonly string[] | undefined | null,
): AboutSectionKey[] {
  const result: AboutSectionKey[] = [];

  for (const key of order ?? []) {
    if ((aboutSectionKeys as readonly string[]).includes(key)) {
      const typed = key as AboutSectionKey;
      if (!result.includes(typed)) result.push(typed);
    }
  }

  for (const key of defaultSectionOrder) {
    if (!result.includes(key)) result.push(key);
  }

  return result;
}

export type MissionItemLike =
  | string
  | { text: string; image?: string; imageAlt?: string };

export interface MissionItemDraft {
  text: string;
  image: string;
  imageAlt: string;
}

export function normalizeMissionItem(item: MissionItemLike): MissionItemDraft {
  if (typeof item === "string") {
    return { text: item, image: "", imageAlt: "" };
  }

  return {
    text: item.text,
    image: item.image ?? "",
    imageAlt: item.imageAlt ?? "",
  };
}

export function normalizeMissionItems(
  items: MissionItemLike[] | undefined,
): MissionItemDraft[] {
  return (items ?? []).map(normalizeMissionItem);
}

export function missionItemText(item: MissionItemLike): string {
  return typeof item === "string" ? item : item.text;
}

export function missionItemImage(item: MissionItemLike): string {
  return typeof item === "string" ? "" : item.image ?? "";
}

export function missionItemImageAlt(item: MissionItemLike): string {
  return typeof item === "string" ? "" : item.imageAlt ?? "";
}

export function aboutSectionOrder(about: AboutContent): AboutSectionKey[] {
  return normalizeAboutSectionOrder(about.sectionOrder);
}
