import { ApiError, apiError, apiSuccess, requireApiUser } from "@/lib/auth/api";
import { listActivity } from "@/lib/admin/activity-service";
import { getAdminUser } from "@/lib/admin/user-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  try {
    await requireApiUser("users.manage");
    const { id } = await params;

    if (!/^[a-f0-9]{24}$/i.test(id)) {
      throw new ApiError(400, "ID pengguna tidak valid.");
    }

    await getAdminUser(id);

    const search = new URL(request.url).searchParams;
    const data = await listActivity(
      {
        page: search.get("page") ?? undefined,
        perPage: search.get("perPage") ?? undefined,
      },
      { actorId: id },
    );

    return apiSuccess(data);
  } catch (error) {
    return apiError(error);
  }
}
