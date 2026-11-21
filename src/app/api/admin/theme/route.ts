import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { getThemeAdmin, saveTheme } from "@/lib/admin/theme-service";
import { themeInputSchema } from "@/lib/validation/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    await requireApiUser("theme.manage");
    const theme = await getThemeAdmin();
    return apiSuccess({ theme });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("theme.manage");
    const body = await parseJson(request, themeInputSchema);

    const theme = await saveTheme(body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess({ theme });
  } catch (error) {
    return apiError(error);
  }
}
