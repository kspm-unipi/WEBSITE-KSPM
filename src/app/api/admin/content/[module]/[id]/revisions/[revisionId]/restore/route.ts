import { apiError, apiSuccess, assertSameOrigin, requireApiUser } from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { restoreRevision } from "@/lib/admin/content-service";
import { assertModulePermission } from "@/lib/admin/module-permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ module: string; id: string; revisionId: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("revisions.restore");
    const { module, id, revisionId } = await context.params;
    assertModulePermission(user.role, module, "update");

    const record = await restoreRevision(module, id, revisionId, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(record);
  } catch (error) {
    return apiError(error);
  }
}
