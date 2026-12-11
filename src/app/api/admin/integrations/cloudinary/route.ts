import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import {
  getCloudinaryIntegration,
  saveCloudinaryIntegration,
} from "@/lib/admin/integration-service";
import { cloudinaryIntegrationInputSchema } from "@/lib/validation/integrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    await requireApiUser("integrations.manage");
    const data = await getCloudinaryIntegration();
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("integrations.manage");
    const body = await parseJson(request, cloudinaryIntegrationInputSchema);

    const state = await saveCloudinaryIntegration(body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(state);
  } catch (error) {
    return apiError(error);
  }
}
