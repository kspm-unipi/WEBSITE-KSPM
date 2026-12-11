import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { testCloudinaryIntegration } from "@/lib/admin/integration-service";
import { cloudinaryIntegrationInputSchema } from "@/lib/validation/integrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    await requireApiUser("integrations.manage");
    const body = await parseJson(request, cloudinaryIntegrationInputSchema);

    const result = await testCloudinaryIntegration(body);
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
