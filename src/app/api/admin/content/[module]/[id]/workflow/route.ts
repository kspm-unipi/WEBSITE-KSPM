import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { runWorkflow } from "@/lib/admin/content-service";
import { assertModulePermission } from "@/lib/admin/module-permissions";
import { workflowActionSchema } from "@/lib/validation/admin-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ module: string; id: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { module, id } = await context.params;

    const { action } = await parseJson(request, workflowActionSchema);

    assertModulePermission(
      user.role,
      module,
      action === "submit_review" ? "update" : "publish",
    );

    const record = await runWorkflow(module, id, action, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(record);
  } catch (error) {
    return apiError(error);
  }
}
