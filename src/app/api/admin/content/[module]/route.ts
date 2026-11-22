import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { createContent, listContent } from "@/lib/admin/content-service";
import { assertModulePermission } from "@/lib/admin/module-permissions";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ module: string }> },
): Promise<Response> {
  try {
    const user = await requireApiUser();
    const { module } = await context.params;
    assertModulePermission(user.role, module, "read");
    const url = new URL(request.url);

    const result = await listContent(module, {
      q: url.searchParams.get("q") ?? undefined,
      status: (url.searchParams.get("status") ?? undefined) as never,
      category: url.searchParams.get("category") ?? undefined,
      period: url.searchParams.get("period") ?? undefined,
      sort: (url.searchParams.get("sort") ?? undefined) as never,
      order: (url.searchParams.get("order") ?? undefined) as never,
      page: (url.searchParams.get("page") ?? undefined) as never,
      perPage: (url.searchParams.get("perPage") ?? undefined) as never,
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ module: string }> },
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { module } = await context.params;
    assertModulePermission(user.role, module, "create");

    const body = await parseJson(request, z.record(z.string(), z.unknown()));
    const record = await createContent(module, body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(record, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
