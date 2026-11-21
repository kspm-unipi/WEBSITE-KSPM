export const themePaletteKeys = [
  "50",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
  "950",
] as const;

export type ThemePaletteKey = (typeof themePaletteKeys)[number];

export interface ThemePalette {
  navy: Record<ThemePaletteKey, string>;
  royal: Record<ThemePaletteKey, string>;
  gold: Record<ThemePaletteKey, string>;
  ink: string;
  mist: string;
}

export interface ThemeValues {
  key: string;
  name: string;
  description: string;
  colors: ThemePalette;
  fonts: { sans: string; display: string };
  radius: { xl: string; "2xl": string; "3xl": string; "4xl": string };
  shadows: { soft: string; card: string; glow: string };
  active: boolean;
  status: "draft" | "review" | "published" | "archived";
}

export const defaultThemeColors: ThemePalette = {
  navy: {
    "50": "#f3f6fc",
    "100": "#e5ecf8",
    "200": "#c5d5ee",
    "300": "#97b3df",
    "400": "#628acb",
    "500": "#3f6bb6",
    "600": "#2f5499",
    "700": "#29447c",
    "800": "#12294f",
    "900": "#0a1b3a",
    "950": "#050f24",
  },
  royal: {
    "50": "#eef4ff",
    "100": "#dce7ff",
    "200": "#c1d3ff",
    "300": "#98b6ff",
    "400": "#6d8dfb",
    "500": "#4b67f2",
    "600": "#3348e6",
    "700": "#2938cb",
    "800": "#2431a4",
    "900": "#233182",
    "950": "#171d4c",
  },
  gold: {
    "50": "#fdf9eb",
    "100": "#fbf1c9",
    "200": "#f7e194",
    "300": "#f2cb5b",
    "400": "#eab630",
    "500": "#d99a1b",
    "600": "#bc7714",
    "700": "#965513",
    "800": "#7c4417",
    "900": "#693a18",
    "950": "#3d1d09",
  },
  ink: "#0c1527",
  mist: "#f5f7fb",
};

export const defaultTheme: ThemeValues = {
  key: "default",
  name: "KSPM Default",
  description: "Palet navy, royal, dan gold yang dipakai website KSPM UNIPI.",
  colors: defaultThemeColors,
  fonts: {
    sans: "var(--font-sans)",
    display: "var(--font-display)",
  },
  radius: {
    xl: "0.75rem",
    "2xl": "1rem",
    "3xl": "1.5rem",
    "4xl": "2rem",
  },
  shadows: {
    soft: "0 24px 60px -28px rgba(10, 27, 58, 0.35)",
    card: "0 18px 50px -24px rgba(10, 27, 58, 0.45)",
    glow: "0 0 60px rgba(75, 103, 242, 0.35)",
  },
  active: true,
  status: "published",
};

export const fontOptions = {
  sans: [
    { label: "Bawaan — Plus Jakarta Sans", value: "var(--font-sans)" },
    { label: "System UI", value: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
    { label: "Georgia (serif)", value: "Georgia, 'Times New Roman', serif" },
  ],
  display: [
    { label: "Bawaan — Sora", value: "var(--font-display)" },
    { label: "Plus Jakarta Sans", value: "var(--font-sans)" },
    { label: "Georgia (serif)", value: "Georgia, 'Times New Roman', serif" },
  ],
};

export function cloneTheme(theme: ThemeValues): ThemeValues {
  return JSON.parse(JSON.stringify(theme)) as ThemeValues;
}

export function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 0;

  const channels = [0, 2, 4].map((offset) => {
    const value = parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}
