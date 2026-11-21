import { apiError, apiSuccess, requireApiUser } from "@/lib/auth/api";
import { listRevisions } from "@/lib/admin/content-service";
import { assertModulePermission } from "@/lib/admin/module-permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ module: string; id: string }> },
): Promise<Response> {
  try {
    const user = await requireApiUser();
    const { module, id } = await context.params;
    assertModulePermission(user.role, module, "read");
    const revisions = await listRevisions(module, id);
    return apiSuccess({ revisions });
  } catch (error) {
    return apiError(error);
  }
}
