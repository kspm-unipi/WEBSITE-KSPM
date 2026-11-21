import { apiError, apiSuccess, requireApiUser } from "@/lib/auth/api";
import { searchAdminContent } from "@/lib/cms/search";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  try {
    await requireApiUser("content.read");

    const query = new URL(request.url).searchParams.get("q") ?? "";
    const results = await searchAdminContent(query);

    return apiSuccess({ results });
  } catch (error) {
    return apiError(error);
  }
}
