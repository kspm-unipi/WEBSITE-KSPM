import "server-only";
import type { NavLink, SeoContent, SiteSettings } from "@content/types";
import {
  navLinks as fallbackNavLinks,
  primaryNavCta as fallbackPrimaryNavCta,
  seo as fallbackSeo,
  settings as fallbackSettings,
} from "@content/08-SETTINGS";
import { connectToDatabase } from "../mongodb";
import { NavigationModel, type NavigationDoc } from "@/models/Navigation";
import { SiteSettingsModel, type SiteSettingsDoc } from "@/models/SiteSettings";
import {
  navigationInputSchema,
  seoContentSchema,
  siteSettingsInputSchema,
} from "../validation/settings.ts";
import { getHomeSections } from "./pages";

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    await connectToDatabase();
    const doc = await SiteSettingsModel.findOne({
      key: "global",
      deletedAt: null,
      status: "published",
    }).lean<SiteSettingsDoc>();

    if (!doc) return fallbackSettings;

    const parsed = siteSettingsInputSchema.safeParse(doc);
    if (!parsed.success) return fallbackSettings;

    const base = parsed.data;
    const sections = await getHomeSections();

    return {
      organizationName: base.organizationName,
      shortName: base.shortName,
      fullName: base.fullName,
      university: base.university,
      tagline: base.tagline,
      period: base.period,
      logo: base.logo,
      email: base.email,
      whatsapp: base.whatsapp,
      whatsappDisplay: base.whatsappDisplay,
      whatsappGroup: base.whatsappGroup,
      instagram: base.instagram,
      instagramHandle: base.instagramHandle,
      address: base.address,
      addressShort: base.addressShort,
      mapsUrl: base.mapsUrl,
      officeHours: base.officeHours,
      hero: sections.hero,
      stats: base.stats,
      ticker: sections.ticker,
      footer: base.footer,
      labels: base.labels,
      cta: sections.cta,
    };
  } catch {
    return fallbackSettings;
  }
}

export async function getSeo(): Promise<SeoContent> {
  try {
    await connectToDatabase();
    const doc = await SiteSettingsModel.findOne({
      key: "global",
      deletedAt: null,
      status: "published",
    })
      .select("seo")
      .lean<Pick<SiteSettingsDoc, "seo">>();

    if (doc?.seo) {
      const parsed = seoContentSchema.safeParse(doc.seo);
      if (parsed.success) return parsed.data;
    }
  } catch {
    // jatuh ke konten lokal
  }

  return fallbackSeo;
}

export interface SiteNavigation {
  links: NavLink[];
  cta: NavLink;
}

export async function getNavigation(): Promise<SiteNavigation> {
  try {
    await connectToDatabase();
    const doc = await NavigationModel.findOne({
      key: "main",
      deletedAt: null,
      status: "published",
    }).lean<NavigationDoc>();

    if (doc) {
      const parsed = navigationInputSchema.safeParse(doc);
      if (parsed.success) {
        const links = parsed.data.items
          .filter((item) => item.visible)
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((item) => ({
            label: item.label,
            href: item.href,
            children: (item.children ?? [])
              .filter((child) => child.visible)
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((child) => ({ label: child.label, href: child.href })),
          }));

        if (links.length > 0) {
          return {
            links,
            cta: {
              label: parsed.data.cta.label,
              href: parsed.data.cta.href,
            },
          };
        }
      }
    }
  } catch {
    // jatuh ke konten lokal
  }

  return { links: fallbackNavLinks, cta: fallbackPrimaryNavCta };
}
