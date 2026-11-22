import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import {
  deleteLeadershipPeriod,
  updateLeadershipPeriod,
} from "@/lib/admin/period-service";
import { leadershipPeriodUpdateSchema } from "@/lib/validation/leadership-period";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    assertSameOrigin(request);
    const actor = await requireApiUser("content.update");
    const { id } = await params;
    const body = await parseJson(request, leadershipPeriodUpdateSchema);

    const updated = await updateLeadershipPeriod(id, body, actor, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(updated);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    assertSameOrigin(request);
    const actor = await requireApiUser("content.delete");
    const { id } = await params;

    const result = await deleteLeadershipPeriod(id, actor, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
