import "server-only";
import { connectToDatabase } from "../mongodb";
import { ThemeModel, type ThemeDoc } from "@/models/Theme";
import { themeInputSchema, type ThemeInput } from "../validation/settings.ts";

export async function getActiveTheme(): Promise<ThemeInput | null> {
  try {
    await connectToDatabase();
    const doc = await ThemeModel.findOne({
      active: true,
      deletedAt: null,
      status: "published",
    }).lean<ThemeDoc>();

    if (doc) {
      const parsed = themeInputSchema.safeParse(doc);
      if (parsed.success) return parsed.data;
    }
  } catch {
    // tema opsional; halaman tetap memakai token Tailwind bawaan
  }

  return null;
}
