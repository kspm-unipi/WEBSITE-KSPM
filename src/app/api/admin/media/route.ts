import { apiError, apiSuccess, requireApiUser } from "@/lib/auth/api";
import { listMediaAdmin } from "@/lib/admin/media-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try {
    await requireApiUser("media.read");
    const url = new URL(request.url);

    const result = await listMediaAdmin({
      q: url.searchParams.get("q") ?? undefined,
      folder: url.searchParams.get("folder") ?? undefined,
      format: url.searchParams.get("format") ?? undefined,
      page: Number(url.searchParams.get("page") ?? 1) || 1,
      perPage: Number(url.searchParams.get("perPage") ?? 24) || 24,
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
