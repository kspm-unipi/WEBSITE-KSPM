import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import {
  deleteContent,
  getContentRecord,
  updateContent,
} from "@/lib/admin/content-service";
import { assertModulePermission } from "@/lib/admin/module-permissions";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ module: string; id: string }> };

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const user = await requireApiUser();
    const { module, id } = await context.params;
    assertModulePermission(user.role, module, "read");
    const record = await getContentRecord(module, id);
    return apiSuccess(record);
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { module, id } = await context.params;
    assertModulePermission(user.role, module, "update");

    const body = await parseJson(request, z.record(z.string(), z.unknown()));
    const record = await updateContent(module, id, body, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(record);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { module, id } = await context.params;
    assertModulePermission(user.role, module, "delete");

    const result = await deleteContent(module, id, user, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
