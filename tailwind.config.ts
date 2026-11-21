import type { Config } from "tailwindcss";

/**
 * Palet merek memakai CSS variable agar tema dari CMS bisa diterapkan
 * tanpa mengubah kelas di komponen. Fallback hex menjaga tampilan bawaan
 * tetap sama ketika tema tidak diatur.
 */
const hexToChannels = (hex: string): string => {
  const value = hex.replace("#", "");
  return [0, 2, 4]
    .map((offset) => parseInt(value.slice(offset, offset + 2), 16))
    .join(" ");
};

const withAlpha = (name: string, hex: string) =>
  `rgb(var(--color-${name}, ${hexToChannels(hex)}) / <alpha-value>)`;

const palette = (name: string, shades: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(shades).map(([shade, hex]) => [shade, withAlpha(`${name}-${shade}`, hex)]),
  );

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: palette("navy", {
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
        }),
        royal: palette("royal", {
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
        }),
        gold: palette("gold", {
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
        }),
        ink: withAlpha("ink", "#0c1527"),
        mist: withAlpha("mist", "#f5f7fb"),
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "sans-serif"],
      },
      boxShadow: {
        soft: "var(--shadow-soft, 0 24px 60px -28px rgba(10, 27, 58, 0.35))",
        card: "var(--shadow-card, 0 18px 50px -24px rgba(10, 27, 58, 0.45))",
        glow: "var(--shadow-glow, 0 0 60px rgba(75, 103, 242, 0.35))",
      },
      borderRadius: {
        xl: "var(--radius-xl, 0.75rem)",
        "2xl": "var(--radius-2xl, 1rem)",
        "3xl": "var(--radius-3xl, 1.5rem)",
        "4xl": "var(--radius-4xl, 2rem)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to bottom, rgba(5,15,36,0), rgba(5,15,36,0.85))",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
      },
      animation: {
        marquee: "marquee 32s linear infinite",
        "fade-up": "fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both",
        float: "float 7s ease-in-out infinite",
        shimmer: "shimmer 6s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
