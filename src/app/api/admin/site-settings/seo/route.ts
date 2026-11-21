import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { updateSeo } from "@/lib/admin/settings-service";
import { seoContentSchema } from "@/lib/validation/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("settings.manage");
    const body = await parseJson(request, seoContentSchema);

    const seo = await updateSeo(body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess({ seo });
  } catch (error) {
    return apiError(error);
  }
}
