import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import {
  createLeadershipPeriod,
  listLeadershipPeriods,
} from "@/lib/admin/period-service";
import { leadershipPeriodCreateSchema } from "@/lib/validation/leadership-period";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function queryFrom(request: Request): Record<string, string | undefined> {
  const params = new URL(request.url).searchParams;
  return {
    q: params.get("q") ?? undefined,
    page: params.get("page") ?? undefined,
    perPage: params.get("perPage") ?? undefined,
  };
}

export async function GET(request: Request): Promise<Response> {
  try {
    await requireApiUser("content.read");
    const data = await listLeadershipPeriods(queryFrom(request));
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const actor = await requireApiUser("content.create");
    const body = await parseJson(request, leadershipPeriodCreateSchema);

    const created = await createLeadershipPeriod(body, actor, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(created, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
