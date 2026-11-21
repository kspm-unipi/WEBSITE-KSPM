import { apiError, apiSuccess, requireApiUser } from "@/lib/auth/api";
import { assertModulePermission } from "@/lib/admin/module-permissions";
import { connectToDatabase } from "@/lib/mongodb";
import { CategoryModel } from "@/models/Category";
import { TagModel } from "@/models/Tag";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const user = await requireApiUser();
    assertModulePermission(user.role, "artikel", "read");
    await connectToDatabase();

    const [categories, tags] = await Promise.all([
      CategoryModel.find({ deletedAt: null })
        .sort({ order: 1, name: 1 })
        .select("name slug order status")
        .lean<{ name: string; slug: string; order: number; status: string }[]>(),
      TagModel.find({ deletedAt: null })
        .sort({ order: 1, name: 1 })
        .select("name slug order status")
        .lean<{ name: string; slug: string; order: number; status: string }[]>(),
    ]);

    return apiSuccess({
      categories: categories.map((item) => item.name),
      tags: tags.map((item) => item.name),
      categoryOptions: categories.map((item) => ({
        name: item.name,
        slug: item.slug,
        status: item.status,
      })),
      tagOptions: tags.map((item) => ({
        name: item.name,
        slug: item.slug,
        status: item.status,
      })),
    });
  } catch (error) {
    return apiError(error);
  }
}
