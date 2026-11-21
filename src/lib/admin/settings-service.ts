import "server-only";
import { revalidatePath } from "next/cache";
import { ApiError, parseData } from "@/lib/auth/api";
import { logActivity } from "@/lib/auth/audit";
import type { Actor, AuditContext } from "@/lib/admin/content-service";
import { connectToDatabase } from "@/lib/mongodb";
import { SiteSettingsModel } from "@/models/SiteSettings";
import {
  seoContentSchema,
  siteSettingsInputSchema,
  type SeoContentInput,
  type SiteSettingsInput,
} from "@/lib/validation/settings";
import { seo as fallbackSeo, settings as fallbackSettings } from "@content/08-SETTINGS";

export type SettingsData = Omit<SiteSettingsInput, "seedKey" | "key" | "status" | "seo">;

function fallbackSettingsData(): SettingsData {
  const source = fallbackSettings as unknown as Record<string, unknown>;

  return {
    organizationName: String(source.organizationName ?? ""),
    shortName: String(source.shortName ?? ""),
    fullName: String(source.fullName ?? ""),
    university: String(source.university ?? ""),
    tagline: String(source.tagline ?? ""),
    period: String(source.period ?? ""),
    logo: String(source.logo ?? ""),
    email: String(source.email ?? ""),
    whatsapp: String(source.whatsapp ?? ""),
    whatsappDisplay: String(source.whatsappDisplay ?? ""),
    whatsappGroup: String(source.whatsappGroup ?? ""),
    instagram: String(source.instagram ?? ""),
    instagramHandle: String(source.instagramHandle ?? ""),
    address: String(source.address ?? ""),
    addressShort: String(source.addressShort ?? ""),
    mapsUrl: String(source.mapsUrl ?? ""),
    officeHours: String(source.officeHours ?? ""),
    stats: (source.stats as SettingsData["stats"]) ?? [],
    footer: (source.footer as SettingsData["footer"]) ?? {
      description: "",
      copyright: "",
      credit: "",
    },
    labels: (source.labels as SettingsData["labels"]) ?? ({} as SettingsData["labels"]),
    cta: (source.cta as SettingsData["cta"]) ?? ({} as SettingsData["cta"]),
  };
}

function toSettingsData(input: SiteSettingsInput): SettingsData {
  const {
    organizationName,
    shortName,
    fullName,
    university,
    tagline,
    period,
    logo,
    email,
    whatsapp,
    whatsappDisplay,
    whatsappGroup,
    instagram,
    instagramHandle,
    address,
    addressShort,
    mapsUrl,
    officeHours,
    stats,
    footer,
    labels,
    cta,
  } = input;

  return {
    organizationName,
    shortName,
    fullName,
    university,
    tagline,
    period,
    logo,
    email,
    whatsapp,
    whatsappDisplay,
    whatsappGroup,
    instagram,
    instagramHandle,
    address,
    addressShort,
    mapsUrl,
    officeHours,
    stats,
    footer,
    labels,
    cta,
  };
}

function revalidateSite() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // di luar konteks request (CLI) revalidate dilewati
  }
}

export async function getSettingsAdmin(): Promise<{
  settings: SettingsData;
  seo: SeoContentInput;
}> {
  await connectToDatabase();

  const doc = await SiteSettingsModel.findOne({ key: "global", deletedAt: null }).lean();
  const parsedSettings = doc ? siteSettingsInputSchema.safeParse(doc) : null;
  const parsedSeo = doc?.seo ? seoContentSchema.safeParse(doc.seo) : null;

  return {
    settings: parsedSettings?.success ? toSettingsData(parsedSettings.data) : fallbackSettingsData(),
    seo: parsedSeo?.success ? parsedSeo.data : (fallbackSeo as SeoContentInput),
  };
}

export async function updateSettings(
  input: unknown,
  actor: Actor,
  ctx?: AuditContext,
): Promise<SettingsData> {
  const parsed = parseData(siteSettingsInputSchema, input);
  const data = toSettingsData(parsed);

  await connectToDatabase();

  await SiteSettingsModel.findOneAndUpdate(
    { key: "global" },
    {
      $set: {
        ...data,
        updatedBy: actor.id,
      },
      $setOnInsert: {
        key: "global",
        seedKey: "settings:global",
        status: "published",
        createdBy: actor.id,
        deletedAt: null,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  await logActivity({
    actor,
    action: "update",
    entityType: "site_settings",
    description: "Memperbarui identitas dan pengaturan situs.",
    metadata: { fields: Object.keys(data) },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidateSite();

  return data;
}

export async function updateSeo(
  input: unknown,
  actor: Actor,
  ctx?: AuditContext,
): Promise<SeoContentInput> {
  const parsed = parseData(seoContentSchema, input);

  await connectToDatabase();

  const updated = await SiteSettingsModel.findOneAndUpdate(
    { key: "global" },
    { $set: { seo: parsed, updatedBy: actor.id } },
    { returnDocument: "after" },
  ).lean();

  if (!updated) {
    throw new ApiError(
      409,
      "Pengaturan situs belum tersedia. Simpan tab Identitas terlebih dahulu.",
    );
  }

  await logActivity({
    actor,
    action: "update",
    entityType: "site_settings",
    description: "Memperbarui pengaturan SEO global.",
    metadata: { fields: Object.keys(parsed) },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidateSite();

  return parsed;
}
