import {
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import { createAdminUser, listAdmins } from "@/lib/admin/user-service";
import { adminCreateSchema } from "@/lib/validation/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function queryFrom(request: Request): Record<string, string | undefined> {
  const params = new URL(request.url).searchParams;
  return {
    q: params.get("q") ?? undefined,
    role: params.get("role") ?? undefined,
    status: params.get("status") ?? undefined,
    page: params.get("page") ?? undefined,
    perPage: params.get("perPage") ?? undefined,
  };
}

export async function GET(request: Request): Promise<Response> {
  try {
    await requireApiUser("users.manage");
    const data = await listAdmins(queryFrom(request));
    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireApiUser("users.manage");
    const body = await parseJson(request, adminCreateSchema);

    const created = await createAdminUser(
      {
        name: body.name,
        email: body.email,
        role: body.role,
        isActive: body.isActive,
        avatar: body.avatar,
        password: body.password,
      },
      user,
      { ip: getClientIp(request), userAgent: getUserAgent(request) },
    );

    return apiSuccess(created, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
