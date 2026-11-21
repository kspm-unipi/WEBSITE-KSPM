import type { CSSProperties } from "react";

/**
 * Desain per-seksi untuk Website Builder. Nilai dinormalkan sebelum disimpan
 * dan dipakai bersama oleh dashboard, pratinjau admin, dan halaman publik.
 */
export const layoutPresetOptions = [
  { value: "default", label: "Default (mengikuti desain situs)" },
  { value: "split", label: "Split — gambar kiri, teks kanan" },
  { value: "centered", label: "Tengah — fokus konten" },
  { value: "compact", label: "Ringkas — rapat dan kecil" },
  { value: "full", label: "Lebar penuh — sinematik" },
  { value: "overlay", label: "Overlay gelap — latar gradasi" },
  { value: "floating", label: "Kartu mengambang" },
] as const;

export const widthOptions = [
  { value: "narrow", label: "Sempit" },
  { value: "default", label: "Standar" },
  { value: "wide", label: "Lebar" },
  { value: "full", label: "Penuh" },
] as const;

export const spacingOptions = [
  { value: "none", label: "Tanpa jarak vertikal" },
  { value: "compact", label: "Rapat" },
  { value: "normal", label: "Standar" },
  { value: "spacious", label: "Longgar" },
] as const;

export const alignOptions = [
  { value: "left", label: "Kiri" },
  { value: "center", label: "Tengah" },
  { value: "right", label: "Kanan" },
] as const;

export const toneOptions = [
  { value: "default", label: "Mengikuti desain" },
  { value: "light", label: "Terang (latar gelap)" },
  { value: "dark", label: "Gelap (latar terang)" },
  { value: "muted", label: "Lembut" },
] as const;

export const fontOptions = [
  { value: "display", label: "Display (judul merek)" },
  { value: "sans", label: "Sans-serif" },
  { value: "serif", label: "Serif" },
] as const;

export const headingSizeOptions = [
  { value: "sm", label: "Kecil" },
  { value: "md", label: "Standar" },
  { value: "lg", label: "Besar" },
  { value: "xl", label: "Sangat besar" },
] as const;

export const imageSizeOptions = [
  { value: "default", label: "Mengikuti desain seksi" },
  { value: "sm", label: "Kecil" },
  { value: "md", label: "Sedang" },
  { value: "lg", label: "Besar" },
  { value: "full", label: "Penuh" },
] as const;

export const imagePositionOptions = [
  { value: "default", label: "Mengikuti desain seksi" },
  { value: "left", label: "Kiri" },
  { value: "right", label: "Kanan" },
  { value: "top", label: "Atas" },
  { value: "background", label: "Jadi latar" },
] as const;

export const ctaPositionOptions = [
  { value: "left", label: "Kiri" },
  { value: "center", label: "Tengah" },
  { value: "right", label: "Kanan" },
] as const;

export const badgePositionOptions = [
  { value: "inline", label: "Menyatu dengan teks" },
  { value: "top-left", label: "Kiri atas" },
  { value: "top-right", label: "Kanan atas" },
] as const;

export const radiusOptions = [
  { value: "none", label: "Tanpa sudut bulat" },
  { value: "sm", label: "Kecil" },
  { value: "md", label: "Sedang" },
  { value: "lg", label: "Besar" },
  { value: "xl", label: "Sangat besar" },
] as const;

export const mediaAspectOptions = [
  { value: "auto", label: "Otomatis (mengikuti desain)" },
  { value: "square", label: "1:1 — Persegi" },
  { value: "landscape", label: "4:3 — Lanskap" },
  { value: "portrait", label: "4:5 — Potret" },
  { value: "wide", label: "16:9 — Layar lebar" },
  { value: "tall", label: "3:4 — Tinggi" },
] as const;

export const mediaRadiusOptions = [
  { value: "inherit", label: "Ikuti desain seksi" },
  { value: "none", label: "Tanpa sudut bulat" },
  { value: "sm", label: "Kecil" },
  { value: "md", label: "Sedang" },
  { value: "lg", label: "Besar" },
  { value: "xl", label: "Sangat besar" },
] as const;

export const mediaObjectFitOptions = [
  { value: "cover", label: "Cover — penuhi bingkai" },
  { value: "contain", label: "Contain — muat seluruh gambar" },
] as const;

export const floatingPositionOptions = [
  { value: "auto", label: "Otomatis (mengikuti desain)" },
  { value: "top-left", label: "Kartu di kiri atas" },
  { value: "top-right", label: "Kartu di kanan atas" },
  { value: "bottom-left", label: "Kartu di kiri bawah" },
  { value: "bottom-right", label: "Kartu di kanan bawah" },
] as const;

export const backgroundPositionOptions = [
  { value: "center", label: "Tengah" },
  { value: "top", label: "Atas" },
  { value: "bottom", label: "Bawah" },
  { value: "left", label: "Kiri" },
  { value: "right", label: "Kanan" },
] as const;

export const backgroundSizeOptions = [
  { value: "cover", label: "Penuh (cover)" },
  { value: "contain", label: "Muat seluruh gambar (contain)" },
] as const;

export const shadowOptions = [
  { value: "none", label: "Tanpa bayangan" },
  { value: "soft", label: "Bayangan lembut" },
  { value: "strong", label: "Bayangan kuat" },
] as const;

export const backgroundTypeOptions = [
  { value: "default", label: "Mengikuti desain" },
  { value: "color", label: "Warna solid" },
  { value: "gradient", label: "Gradasi" },
  { value: "image", label: "Gambar latar" },
] as const;

export const breakpointOptions = [
  { value: "desktop", label: "Desktop" },
  { value: "tablet", label: "Tablet" },
  { value: "mobile", label: "Mobile" },
] as const;

type Option<T extends string> = readonly { value: T; label: string }[];

export type LayoutPreset = (typeof layoutPresetOptions)[number]["value"];
export type SectionWidth = (typeof widthOptions)[number]["value"];
export type SectionSpacing = (typeof spacingOptions)[number]["value"];
export type SectionAlign = (typeof alignOptions)[number]["value"];
export type SectionTone = (typeof toneOptions)[number]["value"];
export type SectionFont = (typeof fontOptions)[number]["value"];
export type SectionHeadingSize = (typeof headingSizeOptions)[number]["value"];
export type SectionImageSize = (typeof imageSizeOptions)[number]["value"];
export type SectionImagePosition = (typeof imagePositionOptions)[number]["value"];
export type SectionCtaPosition = (typeof ctaPositionOptions)[number]["value"];
export type SectionBadgePosition = (typeof badgePositionOptions)[number]["value"];
export type SectionRadius = (typeof radiusOptions)[number]["value"];
export type SectionShadow = (typeof shadowOptions)[number]["value"];
export type SectionBackgroundType = (typeof backgroundTypeOptions)[number]["value"];
export type SectionBreakpoint = (typeof breakpointOptions)[number]["value"];
export type SectionMediaAspect = (typeof mediaAspectOptions)[number]["value"];
export type SectionMediaRadius = (typeof mediaRadiusOptions)[number]["value"];
export type SectionMediaObjectFit = (typeof mediaObjectFitOptions)[number]["value"];
export type SectionFloatingPosition = (typeof floatingPositionOptions)[number]["value"];
export type SectionBackgroundPosition = (typeof backgroundPositionOptions)[number]["value"];
export type SectionBackgroundSize = (typeof backgroundSizeOptions)[number]["value"];

export interface SectionBackground {
  type: SectionBackgroundType;
  color: string;
  gradientFrom: string;
  gradientTo: string;
  image: string;
  overlay: number;
  position: SectionBackgroundPosition;
  size: SectionBackgroundSize;
}

export interface ResponsiveOverrides {
  spacing?: Exclude<SectionSpacing, "normal">;
  minHeight?: number;
  align?: SectionAlign;
  imagePosition?: SectionImagePosition;
  imageSize?: SectionImageSize;
  paddingTop?: number;
  paddingBottom?: number;
  marginTop?: number;
  marginBottom?: number;
  mediaAspect?: SectionMediaAspect;
  mediaZoom?: number;
  mediaObjectX?: number;
  mediaObjectY?: number;
}

export interface SectionDesign {
  preset: LayoutPreset;
  background: SectionBackground;
  tone: SectionTone;
  textColor: string;
  font: SectionFont;
  headingSize: SectionHeadingSize;
  width: SectionWidth;
  spacing: SectionSpacing;
  minHeight: number;
  align: SectionAlign;
  imageSize: SectionImageSize;
  imagePosition: SectionImagePosition;
  ctaPosition: SectionCtaPosition;
  badgePosition: SectionBadgePosition;
  radius: SectionRadius;
  shadow: SectionShadow;
  floatingCards: boolean;
  floatingPosition: SectionFloatingPosition;
  mediaAspect: SectionMediaAspect;
  mediaRadius: SectionMediaRadius;
  mediaObjectX: number;
  mediaObjectY: number;
  mediaZoom: number;
  mediaObjectFit: SectionMediaObjectFit;
  imageOverlay: number;
  paddingTop: number;
  paddingBottom: number;
  marginTop: number;
  marginBottom: number;
  zIndex: number;
  hideOn: { mobile: boolean; tablet: boolean; desktop: boolean };
  responsive: { tablet: ResponsiveOverrides; mobile: ResponsiveOverrides };
}

export const defaultSectionDesign: SectionDesign = {
  preset: "default",
  background: {
    type: "default",
    color: "#ffffff",
    gradientFrom: "#020617",
    gradientTo: "#1e3a8a",
    image: "",
    overlay: 35,
    position: "center",
    size: "cover",
  },
  tone: "default",
  textColor: "",
  font: "display",
  headingSize: "md",
  width: "default",
  spacing: "normal",
  minHeight: 0,
  align: "left",
  imageSize: "default",
  imagePosition: "default",
  ctaPosition: "left",
  badgePosition: "inline",
  radius: "none",
  shadow: "none",
  floatingCards: true,
  floatingPosition: "auto",
  mediaAspect: "auto",
  mediaRadius: "inherit",
  mediaObjectX: 50,
  mediaObjectY: 50,
  mediaZoom: 100,
  mediaObjectFit: "cover",
  imageOverlay: 0,
  paddingTop: 0,
  paddingBottom: 0,
  marginTop: 0,
  marginBottom: 0,
  zIndex: 0,
  hideOn: { mobile: false, tablet: false, desktop: false },
  responsive: { tablet: {}, mobile: {} },
};

function pick<T extends string>(value: unknown, options: Option<T>, fallback: T): T {
  return typeof value === "string" && options.some((option) => option.value === value)
    ? (value as T)
    : fallback;
}

const HEX_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function colorValue(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX_PATTERN.test(value.trim())
    ? value.trim().toLowerCase()
    : fallback;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function assetValue(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|\/)/i.test(trimmed)) return trimmed.slice(0, 800);
  return "";
}

function responsiveOverrides(value: unknown): ResponsiveOverrides {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const output: ResponsiveOverrides = {};

  if (source.spacing !== undefined) {
    const spacing = pick(source.spacing, spacingOptions, "normal");
    if (spacing !== "normal") output.spacing = spacing;
  }
  if (source.minHeight !== undefined) {
    const minHeight = clampInt(source.minHeight, 0, 1600, 0);
    if (minHeight > 0) output.minHeight = minHeight;
  }
  if (source.align !== undefined) {
    output.align = pick(source.align, alignOptions, "left");
  }
  if (source.imagePosition !== undefined) {
    output.imagePosition = pick(source.imagePosition, imagePositionOptions, "default");
  }
  if (source.imageSize !== undefined) {
    output.imageSize = pick(source.imageSize, imageSizeOptions, "default");
  }
  if (source.paddingTop !== undefined) output.paddingTop = clampInt(source.paddingTop, 0, 240, 0);
  if (source.paddingBottom !== undefined) {
    output.paddingBottom = clampInt(source.paddingBottom, 0, 240, 0);
  }
  if (source.marginTop !== undefined) output.marginTop = clampInt(source.marginTop, 0, 160, 0);
  if (source.marginBottom !== undefined) {
    output.marginBottom = clampInt(source.marginBottom, 0, 160, 0);
  }
  if (source.mediaAspect !== undefined) {
    output.mediaAspect = pick(source.mediaAspect, mediaAspectOptions, "auto");
  }
  if (source.mediaZoom !== undefined) output.mediaZoom = clampInt(source.mediaZoom, 100, 200, 100);
  if (source.mediaObjectX !== undefined) {
    output.mediaObjectX = clampInt(source.mediaObjectX, 0, 100, 50);
  }
  if (source.mediaObjectY !== undefined) {
    output.mediaObjectY = clampInt(source.mediaObjectY, 0, 100, 50);
  }

  return output;
}

export function normalizeSectionDesign(input: unknown): SectionDesign {
  const source = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const backgroundSource =
    source.background && typeof source.background === "object"
      ? (source.background as Record<string, unknown>)
      : {};
  const hideSource =
    source.hideOn && typeof source.hideOn === "object"
      ? (source.hideOn as Record<string, unknown>)
      : {};
  const responsiveSource =
    source.responsive && typeof source.responsive === "object"
      ? (source.responsive as Record<string, unknown>)
      : {};

  return {
    preset: pick(source.preset, layoutPresetOptions, "default"),
    background: {
      type: pick(backgroundSource.type, backgroundTypeOptions, "default"),
      color: colorValue(backgroundSource.color, defaultSectionDesign.background.color),
      gradientFrom: colorValue(
        backgroundSource.gradientFrom,
        defaultSectionDesign.background.gradientFrom,
      ),
      gradientTo: colorValue(backgroundSource.gradientTo, defaultSectionDesign.background.gradientTo),
      image: assetValue(backgroundSource.image),
      overlay: clampInt(backgroundSource.overlay, 0, 90, defaultSectionDesign.background.overlay),
      position: pick(
        backgroundSource.position,
        backgroundPositionOptions,
        defaultSectionDesign.background.position,
      ),
      size: pick(backgroundSource.size, backgroundSizeOptions, defaultSectionDesign.background.size),
    },
    tone: pick(source.tone, toneOptions, "default"),
    textColor: colorValue(source.textColor, ""),
    font: pick(source.font, fontOptions, "display"),
    headingSize: pick(source.headingSize, headingSizeOptions, "md"),
    width: pick(source.width, widthOptions, "default"),
    spacing: pick(source.spacing, spacingOptions, "normal"),
    minHeight: clampInt(source.minHeight, 0, 1600, 0),
    align: pick(source.align, alignOptions, "left"),
    imageSize: pick(source.imageSize, imageSizeOptions, "default"),
    imagePosition: pick(source.imagePosition, imagePositionOptions, "default"),
    ctaPosition: pick(source.ctaPosition, ctaPositionOptions, "left"),
    badgePosition: pick(source.badgePosition, badgePositionOptions, "inline"),
    radius: pick(source.radius, radiusOptions, "none"),
    shadow: pick(source.shadow, shadowOptions, "none"),
    floatingCards: source.floatingCards !== false,
    floatingPosition: pick(
      source.floatingPosition,
      floatingPositionOptions,
      defaultSectionDesign.floatingPosition,
    ),
    mediaAspect: pick(
      source.mediaAspect,
      mediaAspectOptions,
      defaultSectionDesign.mediaAspect,
    ),
    mediaRadius: pick(
      source.mediaRadius,
      mediaRadiusOptions,
      defaultSectionDesign.mediaRadius,
    ),
    mediaObjectX: clampInt(source.mediaObjectX, 0, 100, defaultSectionDesign.mediaObjectX),
    mediaObjectY: clampInt(source.mediaObjectY, 0, 100, defaultSectionDesign.mediaObjectY),
    mediaZoom: clampInt(source.mediaZoom, 100, 200, defaultSectionDesign.mediaZoom),
    mediaObjectFit: pick(
      source.mediaObjectFit,
      mediaObjectFitOptions,
      defaultSectionDesign.mediaObjectFit,
    ),
    imageOverlay: clampInt(source.imageOverlay, 0, 90, defaultSectionDesign.imageOverlay),
    paddingTop: clampInt(source.paddingTop, 0, 240, defaultSectionDesign.paddingTop),
    paddingBottom: clampInt(source.paddingBottom, 0, 240, defaultSectionDesign.paddingBottom),
    marginTop: clampInt(source.marginTop, 0, 160, defaultSectionDesign.marginTop),
    marginBottom: clampInt(source.marginBottom, 0, 160, defaultSectionDesign.marginBottom),
    zIndex: clampInt(source.zIndex, 0, 50, defaultSectionDesign.zIndex),
    hideOn: {
      mobile: hideSource.mobile === true,
      tablet: hideSource.tablet === true,
      desktop: hideSource.desktop === true,
    },
    responsive: {
      tablet: responsiveOverrides(responsiveSource.tablet),
      mobile: responsiveOverrides(responsiveSource.mobile),
    },
  };
}

export function presetSectionDesign(preset: LayoutPreset, current: SectionDesign): SectionDesign {
  const base = { ...current, preset };
  const background = { ...current.background };

  switch (preset) {
    case "split":
      return {
        ...base,
        background: { ...background, type: "default" },
        align: "left",
        imagePosition: "left",
        imageSize: "md",
        width: "default",
        spacing: "normal",
        ctaPosition: "left",
        floatingCards: true,
      };
    case "centered":
      return {
        ...base,
        align: "center",
        ctaPosition: "center",
        width: "narrow",
        spacing: "spacious",
        headingSize: "lg",
        badgePosition: "inline",
        floatingCards: false,
      };
    case "compact":
      return {
        ...base,
        spacing: "compact",
        headingSize: "sm",
        radius: "md",
        shadow: "none",
        floatingCards: false,
      };
    case "full":
      return {
        ...base,
        width: "full",
        spacing: "spacious",
        imageSize: "full",
        headingSize: "xl",
        minHeight: 640,
      };
    case "overlay":
      return {
        ...base,
        background: {
          ...background,
          type: "gradient",
          gradientFrom: "#020617",
          gradientTo: "#1e3a8a",
          overlay: 45,
        },
        tone: "light",
        align: "left",
        imagePosition: "background",
        minHeight: 680,
        spacing: "spacious",
        floatingCards: false,
      };
    case "floating":
      return {
        ...base,
        background: { ...background, type: "color", color: "#f5f7fb" },
        radius: "xl",
        shadow: "strong",
        spacing: "spacious",
        imagePosition: "right",
        imageSize: "lg",
        floatingCards: true,
      };
    default:
      return {
        ...defaultSectionDesign,
        // preset "default" tidak menghapus warna/gambar latar kustom
        background,
        textColor: current.textColor,
        responsive: current.responsive,
        hideOn: current.hideOn,
      };
  }
}

const spacingRem: Record<SectionSpacing, string | undefined> = {
  none: "0rem",
  compact: "3rem",
  normal: undefined,
  spacious: "7rem",
};

const headingScale: Record<SectionHeadingSize, string> = {
  sm: "0.85",
  md: "1",
  lg: "1.16",
  xl: "1.34",
};

const radiusRem: Record<SectionRadius, string | undefined> = {
  none: undefined,
  sm: "0.75rem",
  md: "1.5rem",
  lg: "2.25rem",
  xl: "3rem",
};

const shadowValue: Record<SectionShadow, string | undefined> = {
  none: undefined,
  soft: "0 24px 70px -40px rgba(5, 15, 36, 0.45)",
  strong: "0 40px 110px -40px rgba(5, 15, 36, 0.65)",
};

const alignJustify: Record<SectionAlign, string> = {
  left: "flex-start",
  center: "center",
  right: "flex-end",
};

const aspectValue: Record<SectionMediaAspect, string | undefined> = {
  auto: undefined,
  square: "1 / 1",
  landscape: "4 / 3",
  portrait: "4 / 5",
  wide: "16 / 9",
  tall: "3 / 4",
};

const mediaRadiusRem: Record<SectionMediaRadius, string | undefined> = {
  inherit: undefined,
  none: "0px",
  sm: "0.75rem",
  md: "1.5rem",
  lg: "2.25rem",
  xl: "3rem",
};

const backgroundPositionValue: Record<SectionBackgroundPosition, string> = {
  center: "center",
  top: "center top",
  bottom: "center bottom",
  left: "left center",
  right: "right center",
};

/** Kelas posisi untuk kartu mengambang di Hero. */
export function floatingCardPositionClasses(
  design: SectionDesign | undefined,
  card: "portfolio" | "workshop",
): string {
  const position = design?.floatingPosition ?? "auto";

  if (card === "portfolio") {
    switch (position) {
      case "top-right":
        return "absolute -right-3 top-8 sm:-right-8";
      case "bottom-left":
        return "absolute -left-3 bottom-20 sm:-left-8";
      case "bottom-right":
        return "absolute -right-3 bottom-20 sm:-right-8";
      default:
        return "absolute -left-3 top-8 sm:-left-8";
    }
  }

  switch (position) {
    case "top-right":
      return "absolute -left-2 bottom-24 sm:-left-5";
    case "bottom-left":
      return "absolute -left-2 top-20 sm:-left-5";
    case "bottom-right":
      return "absolute -left-2 top-20 sm:-left-5";
    case "top-left":
      return "absolute -right-2 bottom-24 sm:-right-5";
    default:
      return "absolute -right-2 bottom-24 sm:-right-5";
  }
}

export type SectionDesignStyle = CSSProperties & Record<`--${string}`, string | number>;

export function sectionDesignStyle(design: SectionDesign): SectionDesignStyle {
  const style: SectionDesignStyle = {};

  const basePadding = spacingRem[design.spacing];
  if (basePadding !== undefined) {
    style.paddingTop = basePadding;
    style.paddingBottom = basePadding;
  }
  if (design.paddingTop > 0) style.paddingTop = `${design.paddingTop}px`;
  if (design.paddingBottom > 0) style.paddingBottom = `${design.paddingBottom}px`;
  if (design.marginTop > 0) style.marginTop = `${design.marginTop}px`;
  if (design.marginBottom > 0) style.marginBottom = `${design.marginBottom}px`;
  if (design.minHeight > 0) style.minHeight = `${design.minHeight}px`;
  if (design.zIndex > 0) {
    style.position = "relative";
    style.zIndex = design.zIndex;
  }

  const { background } = design;
  if (background.type === "color") {
    style.backgroundColor = background.color;
  } else if (background.type === "gradient") {
    style.backgroundImage = `linear-gradient(135deg, ${background.gradientFrom}, ${background.gradientTo})`;
  } else if (background.type === "image" && background.image) {
    const overlay = Math.min(90, Math.max(0, background.overlay)) / 100;
    style.backgroundImage = `linear-gradient(rgba(2, 6, 23, ${overlay}), rgba(2, 6, 23, ${overlay})), url("${background.image}")`;
    style.backgroundSize = background.size;
    style.backgroundPosition = backgroundPositionValue[background.position];
    style.backgroundRepeat = "no-repeat";
  }

  if (design.textColor) style["--sd-text"] = design.textColor;
  style["--sd-actions"] = alignJustify[design.ctaPosition];
  style["--sd-heading-scale"] = headingScale[design.headingSize];

  style["--sd-img-x"] = `${design.mediaObjectX}%`;
  style["--sd-img-y"] = `${design.mediaObjectY}%`;
  style["--sd-img-zoom"] = String(design.mediaZoom / 100);
  style["--sd-img-fit"] = design.mediaObjectFit;
  style["--sd-media-overlay"] = String(design.imageOverlay / 100);
  const aspect = aspectValue[design.mediaAspect];
  if (aspect) style["--sd-aspect"] = aspect;
  const mediaRadius = mediaRadiusRem[design.mediaRadius];
  if (mediaRadius) style["--sd-media-radius"] = mediaRadius;

  const radius = radiusRem[design.radius];
  if (radius) style.borderRadius = radius;
  const shadow = shadowValue[design.shadow];
  if (shadow) style.boxShadow = shadow;
  if ((radius || shadow) && background.type !== "default") {
    style.marginBlock = "1rem";
    style.marginInline = design.width === "full" ? "1rem" : "0";
  }

  for (const breakpoint of ["tablet", "mobile"] as const) {
    const overrides = design.responsive[breakpoint];
    const suffix = breakpoint === "tablet" ? "md" : "sm";

    if (overrides.spacing) {
      const padding = spacingRem[overrides.spacing];
      if (padding !== undefined) {
        style[`--sd-pt-${suffix}`] = padding;
        style[`--sd-pb-${suffix}`] = padding;
      }
    }
    if (typeof overrides.minHeight === "number" && overrides.minHeight > 0) {
      style[`--sd-minh-${suffix}`] = `${overrides.minHeight}px`;
    }
    if (overrides.align) {
      style[`--sd-align-${suffix}`] = overrides.align;
      style[`--sd-actions-${suffix}`] = alignJustify[overrides.align];
    }
    if (overrides.paddingTop !== undefined) {
      style[`--sd-pad-t-${suffix}`] = `${overrides.paddingTop}px`;
    }
    if (overrides.paddingBottom !== undefined) {
      style[`--sd-pad-b-${suffix}`] = `${overrides.paddingBottom}px`;
    }
    if (overrides.marginTop !== undefined) {
      style[`--sd-margin-t-${suffix}`] = `${overrides.marginTop}px`;
    }
    if (overrides.marginBottom !== undefined) {
      style[`--sd-margin-b-${suffix}`] = `${overrides.marginBottom}px`;
    }
    if (overrides.mediaAspect) {
      const responsiveAspect = aspectValue[overrides.mediaAspect];
      if (responsiveAspect) style[`--sd-aspect-${suffix}`] = responsiveAspect;
    }
    if (overrides.mediaZoom !== undefined) {
      style[`--sd-img-zoom-${suffix}`] = String(overrides.mediaZoom / 100);
    }
    if (overrides.mediaObjectX !== undefined) {
      style[`--sd-img-x-${suffix}`] = `${overrides.mediaObjectX}%`;
    }
    if (overrides.mediaObjectY !== undefined) {
      style[`--sd-img-y-${suffix}`] = `${overrides.mediaObjectY}%`;
    }
  }

  return style;
}

export function sectionDesignClassName(design: SectionDesign): string {
  return [
    "section-design",
    `section-layout-${design.preset}`,
    `section-width-${design.width}`,
    `section-align-${design.align}`,
    `section-tone-${design.tone}`,
    `section-heading-${design.headingSize}`,
    `section-image-size-${design.imageSize}`,
    `section-image-pos-${design.imagePosition}`,
    `section-cta-${design.ctaPosition}`,
    `section-badge-${design.badgePosition}`,
    `section-font-${design.font}`,
    design.textColor ? "section-custom-text" : "",
    design.floatingCards ? "" : "section-no-floating",
    design.mediaAspect !== "auto" ? "section-media-aspect" : "",
    design.mediaRadius !== "inherit" ? "section-media-radius" : "",
    design.responsive.tablet.spacing ? "section-tablet-spacing" : "",
    design.responsive.tablet.minHeight ? "section-tablet-minheight" : "",
    design.responsive.tablet.align ? "section-tablet-align" : "",
    design.responsive.tablet.paddingTop !== undefined ? "section-tablet-pad-t" : "",
    design.responsive.tablet.paddingBottom !== undefined ? "section-tablet-pad-b" : "",
    design.responsive.tablet.marginTop !== undefined ? "section-tablet-margin-t" : "",
    design.responsive.tablet.marginBottom !== undefined ? "section-tablet-margin-b" : "",
    design.responsive.tablet.mediaAspect ? "section-tablet-aspect" : "",
    design.responsive.tablet.mediaZoom !== undefined ||
    design.responsive.tablet.mediaObjectX !== undefined ||
    design.responsive.tablet.mediaObjectY !== undefined
      ? "section-tablet-imagetools"
      : "",
    design.responsive.mobile.spacing ? "section-mobile-spacing" : "",
    design.responsive.mobile.minHeight ? "section-mobile-minheight" : "",
    design.responsive.mobile.align ? "section-mobile-align" : "",
    design.responsive.mobile.paddingTop !== undefined ? "section-mobile-pad-t" : "",
    design.responsive.mobile.paddingBottom !== undefined ? "section-mobile-pad-b" : "",
    design.responsive.mobile.marginTop !== undefined ? "section-mobile-margin-t" : "",
    design.responsive.mobile.marginBottom !== undefined ? "section-mobile-margin-b" : "",
    design.responsive.mobile.mediaAspect ? "section-mobile-aspect" : "",
    design.responsive.mobile.mediaZoom !== undefined ||
    design.responsive.mobile.mediaObjectX !== undefined ||
    design.responsive.mobile.mediaObjectY !== undefined
      ? "section-mobile-imagetools"
      : "",
    design.hideOn.mobile ? "section-hide-mobile" : "",
    design.hideOn.tablet ? "section-hide-tablet" : "",
    design.hideOn.desktop ? "section-hide-desktop" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Grid hero mengikuti posisi gambar yang dipilih admin. */
export function heroGridClass(design?: SectionDesign): string {
  switch (design?.imagePosition) {
    case "left":
      return "grid-cols-1 lg:grid-cols-[0.98fr_1.02fr]";
    case "top":
      return "grid-cols-1";
    case "background":
      return "grid-cols-1";
    default:
      return "grid-cols-1 lg:grid-cols-[1.02fr_0.98fr]";
  }
}

export function mediaOrderClass(design?: SectionDesign): string {
  if (!design) return "";
  if (design.imagePosition === "left") {
    return "order-first lg:order-first";
  }
  if (design.imagePosition === "right") {
    return "order-last lg:order-last";
  }
  return "";
}

export function mediaSizeClass(design?: SectionDesign): string {
  switch (design?.imageSize) {
    case "sm":
      return "max-w-sm";
    case "md":
      return "max-w-md";
    case "lg":
      return "max-w-xl";
    case "full":
      return "max-w-none";
    default:
      return "";
  }
}

export function mediaVisibleClass(design?: SectionDesign): string {
  return design?.imagePosition === "background" ? "hidden" : "";
}

export function sectionActionsClass(): string {
  return "section-actions";
}
