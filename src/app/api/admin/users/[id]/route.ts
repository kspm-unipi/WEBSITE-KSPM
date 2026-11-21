import {
  ApiError,
  apiError,
  apiSuccess,
  assertSameOrigin,
  parseJson,
  requireApiUser,
} from "@/lib/auth/api";
import { getClientIp, getUserAgent } from "@/lib/auth/request";
import {
  deleteAdminUser,
  getAdminUser,
  updateAdminUser,
} from "@/lib/admin/user-service";
import { adminUpdateSchema } from "@/lib/validation/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  try {
    await requireApiUser("users.manage");
    const { id } = await params;
    const user = await getAdminUser(id);
    return apiSuccess(user);
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    assertSameOrigin(request);
    const actor = await requireApiUser("users.manage");
    const { id } = await params;
    const body = await parseJson(request, adminUpdateSchema);

    if (Object.keys(body).length === 0) {
      throw new ApiError(422, "Tidak ada perubahan yang dikirim.");
    }

    const updated = await updateAdminUser(
      id,
      {
        name: body.name,
        email: body.email,
        role: body.role,
        isActive: body.isActive,
        avatar: body.avatar,
      },
      actor,
      { ip: getClientIp(request), userAgent: getUserAgent(request) },
    );

    return apiSuccess(updated);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    assertSameOrigin(request);
    const actor = await requireApiUser("users.manage");
    const { id } = await params;

    const result = await deleteAdminUser(id, actor, {
      ip: getClientIp(request),
      userAgent: getUserAgent(request),
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(error);
  }
}
