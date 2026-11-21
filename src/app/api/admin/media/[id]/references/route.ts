import { apiError, apiSuccess, requireApiUser } from "@/lib/auth/api";
import { getMediaReferences } from "@/lib/admin/media-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    await requireApiUser("media.read");
    const { id } = await context.params;
    const result = await getMediaReferences(id);
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
