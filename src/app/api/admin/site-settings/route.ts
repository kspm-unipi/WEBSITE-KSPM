import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { getSettingsAdmin, updateSettings } from "@/lib/admin/settings-service";
import { siteSettingsInputSchema } from "@/lib/validation/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateSchema = siteSettingsInputSchema.omit({ seo: true });

export async function GET(): Promise<Response> {
  try {
    await requireApiUser("settings.manage");
    const data = await getSettingsAdmin();
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("settings.manage");
    const body = await parseJson(request, updateSchema);

    const settings = await updateSettings(body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess({ settings });
  } catch (error) {
    return apiError(error);
  }
}
