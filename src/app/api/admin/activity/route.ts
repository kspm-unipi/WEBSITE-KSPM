import { apiError, apiSuccess, requireApiUser } from "@/lib/auth/api";
import { listActivity } from "@/lib/admin/activity-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try {
    await requireApiUser("activity.read");
    const params = new URL(request.url).searchParams;
    const data = await listActivity({
      q: params.get("q") ?? undefined,
      action: params.get("action") ?? undefined,
      entity: params.get("entity") ?? undefined,
      page: params.get("page") ?? undefined,
      perPage: params.get("perPage") ?? undefined,
    });
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}
