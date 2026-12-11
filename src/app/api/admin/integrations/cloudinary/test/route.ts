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

    // Mode "stored" menguji konfigurasi database yang sama dengan jalur upload,
    // sehingga hasil tes tidak bisa "berhasil" karena fallback environment.
    const hasInput = Boolean(body.cloudName || body.apiKey || body.apiSecret);
    const result = await testCloudinaryIntegration(body, hasInput ? "active" : "stored");
    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
