import type { CSSProperties } from "react";
import type { ThemeValues } from "./theme-defaults";
import { themePaletteKeys } from "./theme-defaults";

function hexToChannels(hex: string): string {
  const value = hex.replace("#", "");
  return [0, 2, 4]
    .map((offset) => parseInt(value.slice(offset, offset + 2), 16))
    .join(" ");
}

/**
 * Menerjemahkan tema database menjadi CSS variable yang dipakai
 * tailwind.config.ts. Nilai sentinel `var(--font-*)` tidak ditulis ulang
 * agar font next/font bawaan tetap berlaku.
 */
export function themeStyleVariables(
  theme: ThemeValues | null,
): CSSProperties | undefined {
  if (!theme) return undefined;

  const style: Record<string, string> = {};

  for (const palette of ["navy", "royal", "gold"] as const) {
    for (const shade of themePaletteKeys) {
      const hex = theme.colors[palette]?.[shade];
      if (hex) style[`--color-${palette}-${shade}`] = hexToChannels(hex);
    }
  }

  if (theme.colors.ink) style["--color-ink"] = hexToChannels(theme.colors.ink);
  if (theme.colors.mist) style["--color-mist"] = hexToChannels(theme.colors.mist);

  if (theme.fonts.sans && !theme.fonts.sans.includes("var(--font-sans)")) {
    style["--font-sans"] = theme.fonts.sans;
  }
  if (theme.fonts.display && !theme.fonts.display.includes("var(--font-display)")) {
    style["--font-display"] = theme.fonts.display;
  }

  for (const key of ["xl", "2xl", "3xl", "4xl"] as const) {
    const value = theme.radius[key];
    if (value) style[`--radius-${key}`] = value;
  }

  for (const key of ["soft", "card", "glow"] as const) {
    const value = theme.shadows[key];
    if (value) style[`--shadow-${key}`] = value;
  }

  return style as CSSProperties;
}
