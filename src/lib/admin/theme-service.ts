import "server-only";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/auth/audit";
import type { Actor, AuditContext } from "@/lib/admin/content-service";
import { connectToDatabase } from "@/lib/mongodb";
import { ThemeModel } from "@/models/Theme";
import { themeInputSchema } from "@/lib/validation/settings";
import { cloneTheme, defaultTheme, type ThemeValues } from "@/lib/theme-defaults";
import { parseData } from "@/lib/auth/api";

function revalidateSite() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // di luar konteks request (CLI) revalidate dilewati
  }
}

export async function getThemeAdmin(): Promise<ThemeValues> {
  await connectToDatabase();

  const doc =
    (await ThemeModel.findOne({ active: true, deletedAt: null }).lean()) ??
    (await ThemeModel.findOne({ key: "default", deletedAt: null }).lean());

  if (!doc) return cloneTheme(defaultTheme);

  const parsed = themeInputSchema.safeParse(doc);
  if (!parsed.success) return cloneTheme(defaultTheme);

  return {
    key: parsed.data.key,
    name: parsed.data.name,
    description: parsed.data.description,
    colors: parsed.data.colors,
    fonts: parsed.data.fonts,
    radius: parsed.data.radius,
    shadows: parsed.data.shadows,
    active: parsed.data.active,
    status: parsed.data.status,
  };
}

export async function saveTheme(
  input: unknown,
  actor: Actor,
  ctx?: AuditContext,
): Promise<ThemeValues> {
  const parsed = parseData(themeInputSchema, { ...(input as object), status: "published" });

  await connectToDatabase();

  const doc = await ThemeModel.findOneAndUpdate(
    { key: parsed.key },
    {
      $set: {
        name: parsed.name,
        description: parsed.description,
        colors: parsed.colors,
        fonts: parsed.fonts,
        radius: parsed.radius,
        shadows: parsed.shadows,
        active: parsed.active,
        status: "published",
        updatedBy: actor.id,
      },
      $setOnInsert: {
        createdBy: actor.id,
        deletedAt: null,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  if (parsed.active) {
    await ThemeModel.updateMany(
      { _id: { $ne: doc._id } },
      { $set: { active: false, updatedBy: actor.id } },
    );
  }

  await logActivity({
    actor,
    action: "update",
    entityType: "theme",
    entityId: String(doc._id),
    description: `Memperbarui tema tampilan "${parsed.name}".`,
    metadata: {
      key: parsed.key,
      active: parsed.active,
      sections: ["colors", "fonts", "radius", "shadows"],
    },
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });

  revalidateSite();

  return {
    key: parsed.key,
    name: parsed.name,
    description: parsed.description,
    colors: parsed.colors,
    fonts: parsed.fonts,
    radius: parsed.radius,
    shadows: parsed.shadows,
    active: parsed.active,
    status: "published",
  };
}
